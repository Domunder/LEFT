-- "Markus joined Anna's wedding": a push to the host when a guest joins.
--
-- Only a push. Nothing is shown in the app, which already draws the roster.
--
-- It must not ring 200 times at a wedding, so joins are batched per event:
--
--   the first join after a quiet period   sent at once, with the guest's name
--   joins while that notice's window runs collected in one row and sent when
--                                         the window closes: "3 more people
--                                         joined …" (one: "Anna joined …")
--   a join after the window               the first of a new window
--
-- The existing outbox (`public.notifications`) is one row per event and kind,
-- ever — that uniqueness is what makes its writers idempotent, and it does not
-- fit a notice that repeats. So join notices get a small outbox of their own
-- with the same life cycle (queued -> claimed -> sent or skipped), and
-- `send-notifications` empties both.
--
--   join_notice_window()        how long joins are collected (5 minutes)
--   join_notices                the outbox
--   enqueue_join_notice()       trigger on event_members: the only writer
--   claim_join_notices()        the sender takes what is due
--   join_notice_recipients()    the host's devices, switch applied
--   complete_join_notice()      the sender reports back
--   push_tokens.notify_joins    20's third switch, on by default
--
-- Never for a demo (the template's seeded guests, a visitor's copied roster)
-- and never for an event that is over: a latecomer who opens the album is not
-- news.

-- ---------------------------------------------------------------------------
-- The number
-- ---------------------------------------------------------------------------

create function public.join_notice_window() returns interval
language sql immutable set search_path = '' as $$ select interval '5 minutes' $$;

-- ---------------------------------------------------------------------------
-- The third switch
-- ---------------------------------------------------------------------------

alter table public.push_tokens
  add column notify_joins boolean not null default true;

comment on column public.push_tokens.notify_joins is
  '20''s third switch: tell this device when a guest joins an event its owner hosts.';

-- One more argument, so the function is dropped and made again. A client from
-- before the switch calls it with four named arguments and gets the default.
drop function public.register_push_token(text, text, boolean, boolean);

create function public.register_push_token(
  p_token            text,
  p_platform         text,
  p_notify_developed boolean default true,
  p_notify_reminder  boolean default true,
  p_notify_joins     boolean default true
)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if p_token is null or char_length(p_token) not between 10 and 255 then
    raise exception 'invalid push token' using errcode = '22023';
  end if;

  if p_platform is null or p_platform not in ('ios', 'android') then
    raise exception 'invalid platform' using errcode = '22023';
  end if;

  insert into public.push_tokens as t
    (token, user_id, platform, notify_developed, notify_reminder, notify_joins)
  values (
    p_token, auth.uid(), p_platform,
    coalesce(p_notify_developed, true), coalesce(p_notify_reminder, true),
    coalesce(p_notify_joins, true)
  )
  on conflict (token) do update
    set user_id          = excluded.user_id,
        platform         = excluded.platform,
        notify_developed = excluded.notify_developed,
        notify_reminder  = excluded.notify_reminder,
        notify_joins     = excluded.notify_joins,
        updated_at       = now();
end;
$$;

-- ---------------------------------------------------------------------------
-- The outbox
-- ---------------------------------------------------------------------------

create table public.join_notices (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events (id) on delete cascade,
  -- false: the first join after a quiet period. It opens a window.
  -- true:  everyone who joined while that window ran.
  batched     boolean not null default false,
  -- The guest, as they wrote their name when they joined; on a batched row the
  -- latest one, which is the one the message names when `joined` is 1.
  guest_name  text not null,
  joined      integer not null default 1 check (joined >= 1),
  created_at  timestamptz not null default now(),
  -- When it may be sent: at once, or when the window closes.
  due_at      timestamptz not null default now(),
  -- As in public.notifications: a claim older than five minutes is a sender
  -- that died; `skipped` says why it went to nobody.
  claimed_at  timestamptz,
  sent_at     timestamptz,
  recipients  integer,
  skipped     text
);

create index join_notices_event_idx on public.join_notices (event_id, created_at desc);
create index join_notices_pending_idx on public.join_notices (due_at) where sent_at is null;

-- The only writer. On the roster insert rather than in join_event(), so every
-- way onto a roster is covered and none can forget it; a guest who joins again
-- (join_event() then only updates their name) is not an insert and not news.
--
-- The event's row lock serialises joins (join_event() already holds it), which
-- is what makes "is a window open?" a question with one answer.
--
-- A notice must never cost someone their place: anything that goes wrong here
-- is a warning, and the join stands.
create function public.enqueue_join_notice()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  v_event  public.events%rowtype;
  v_opened timestamptz;
begin
  select * into v_event from public.events e where e.id = new.event_id for update;

  if not found
     or new.user_id = v_event.host_id
     or v_event.demo is not null
     or v_event.status = 'developed'
     or v_event.ends_at <= now() then
    return new;
  end if;

  -- A window is being collected: one more. `claimed_at is null` is asked again
  -- by the update itself, so a row the sender took in the meantime is left as
  -- the sender read it.
  update public.join_notices n
     set joined = n.joined + 1, guest_name = new.display_name
   where n.id = (
           select c.id
             from public.join_notices c
            where c.event_id = new.event_id
              and c.batched
              and c.sent_at is null
              and c.claimed_at is null
            order by c.due_at desc
            limit 1
         )
     and n.claimed_at is null
     and n.sent_at is null;

  if found then
    return new;
  end if;

  -- A named notice went out less than a window ago: this join starts its batch.
  select n.created_at into v_opened
    from public.join_notices n
   where n.event_id = new.event_id
     and not n.batched
     and n.created_at > clock_timestamp() - public.join_notice_window()
   order by n.created_at desc
   limit 1;

  if found then
    insert into public.join_notices (event_id, batched, guest_name, created_at, due_at)
    values (new.event_id, true, new.display_name, clock_timestamp(),
            v_opened + public.join_notice_window());
    return new;
  end if;

  -- Quiet until now: tell the host at once. pg_net posts after this
  -- transaction commits, so the sender finds the row.
  insert into public.join_notices (event_id, guest_name, created_at, due_at)
  values (new.event_id, new.display_name, clock_timestamp(), clock_timestamp());

  perform public.invoke_edge_function('send-notifications');

  return new;
exception
  when others then
    raise warning 'enqueue_join_notice(%): %', new.event_id, sqlerrm;
    return new;
end;
$$;

create trigger event_members_enqueue_join_notice
  after insert on public.event_members
  for each row
  when (new.role <> 'host')
  execute function public.enqueue_join_notice();

-- ---------------------------------------------------------------------------
-- The sender's three doors
-- ---------------------------------------------------------------------------

-- Takes what is due. A notice that waited an hour, or whose event is over, is
-- closed instead of delivered late.
create function public.claim_join_notices(p_limit integer default 20)
returns table (
  id         uuid,
  event_id   uuid,
  event_name text,
  batched    boolean,
  guest_name text,
  joined     integer
)
language plpgsql volatile security definer set search_path = ''
as $$
begin
  update public.join_notices n
     set sent_at = now(), recipients = 0, skipped = 'stale'
    from public.events e
   where e.id = n.event_id
     and n.sent_at is null
     and (
       n.due_at < now() - interval '1 hour'
       or e.status = 'developed'
       or e.ends_at <= now()
     );

  return query
  with picked as (
    select n.id
      from public.join_notices n
     where n.sent_at is null
       and n.due_at <= now()
       and (n.claimed_at is null or n.claimed_at < now() - interval '5 minutes')
     order by n.due_at
     limit greatest(1, least(coalesce(p_limit, 20), 100))
     for update skip locked
  )
  update public.join_notices n
     set claimed_at = now()
    from picked, public.events e
   where n.id = picked.id and e.id = n.event_id
  returning n.id, n.event_id, e.name, n.batched, n.guest_name, n.joined;
end;
$$;

-- The host's devices, and only those with the switch on.
create function public.join_notice_recipients(p_notice_id uuid)
returns table (token text)
language sql stable security definer set search_path = ''
as $$
  select t.token
    from public.join_notices n
    join public.events e      on e.id = n.event_id
    join public.push_tokens t on t.user_id = e.host_id
   where n.id = p_notice_id
     and e.demo is null
     and t.notify_joins;
$$;

create function public.complete_join_notice(
  p_notice_id  uuid,
  p_recipients integer,
  p_skipped    text default null
)
returns void
language sql volatile security definer set search_path = ''
as $$
  update public.join_notices
     set sent_at = now(), recipients = p_recipients, skipped = p_skipped
   where id = p_notice_id and sent_at is null;
$$;

-- The clock's wake-up now looks at both outboxes. This is what sends a batch
-- when its window closes: `notifications-tick` calls it every minute.
create or replace function public.dispatch_notifications()
returns boolean
language plpgsql volatile security definer set search_path = ''
as $$
begin
  if not exists (select 1 from public.notifications n where n.sent_at is null)
     and not exists (
       select 1 from public.join_notices j
        where j.sent_at is null and j.due_at <= now()
     ) then
    return false;
  end if;

  return public.invoke_edge_function('send-notifications');
end;
$$;

-- ---------------------------------------------------------------------------
-- Access
-- ---------------------------------------------------------------------------

alter table public.join_notices enable row level security;

-- No policy: the outbox is the server's alone.
revoke all on public.join_notices from anon, authenticated;
grant select, insert, update, delete on public.join_notices to service_role;

revoke all on function
  public.join_notice_window(),
  public.register_push_token(text, text, boolean, boolean, boolean),
  public.enqueue_join_notice(),
  public.claim_join_notices(integer),
  public.join_notice_recipients(uuid),
  public.complete_join_notice(uuid, integer, text)
from public, anon, authenticated;

grant execute on function
  public.register_push_token(text, text, boolean, boolean, boolean)
to authenticated;

grant execute on function public.claim_join_notices(integer) to service_role;
grant execute on function public.join_notice_recipients(uuid) to service_role;
grant execute on function public.complete_join_notice(uuid, integer, text) to service_role;
