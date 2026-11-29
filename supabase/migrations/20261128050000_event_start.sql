-- The automatic start (1.3.0): the host picks when the cameras open.
--
-- Until now an event went setup -> live only on the host's tap ("Start the
-- Event" on 10). 04 already asks for a start time, but the server kept none.
--
--   events.starts_at     when the cameras open on their own; null = by hand.
--                        Once the event is live it is when it actually started.
--   set_event_start()    the host's door, before the start only
--   start_due_events()   the clock's door, every minute (pg_cron)
--
-- Starting is one thing whoever does it: open_event() flips the status, and the
-- existing trigger (events_deal_missions_on_start) deals and locks the missions.
-- start_event() keeps its signature and its answers.

alter table public.events add column starts_at timestamptz;

comment on column public.events.starts_at is
  'When the event starts on its own (set_event_start). Null: the host starts it by hand. '
  'On a live or developed event: when it started.';

-- Not writable by clients: no column grant. set_event_start() is the door.

create index events_due_start_idx on public.events (starts_at)
  where status = 'setup' and starts_at is not null;

-- ---------------------------------------------------------------------------
-- Starting, by hand or by the clock
-- ---------------------------------------------------------------------------

-- setup -> live, no questions asked. Internal: the caller has decided that the
-- event may start and holds its row lock. The status change fires the missions
-- deal; starts_at becomes the moment it really happened when that is earlier
-- than planned (or nothing was planned).
create function public.open_event(p_event_id uuid)
returns public.events
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_event public.events%rowtype;
begin
  update public.events
     set status = 'live',
         starts_at = least(starts_at, now())
   where id = p_event_id
     and status = 'setup'
     and ends_at > now()
  returning * into v_event;

  if not found then
    raise exception 'this event cannot be started' using errcode = 'P0002';
  end if;

  return v_event;
end;
$$;

-- The host's tap. Unchanged for callers: host only, a second call is a no-op.
create or replace function public.start_event(p_event_id uuid)
returns public.events
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_event public.events%rowtype;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select * into v_event from public.events where id = p_event_id for update;

  if not found then
    raise exception 'no such event' using errcode = 'P0002';
  end if;

  if v_event.host_id <> auth.uid() then
    raise exception 'only the host can start this event' using errcode = '42501';
  end if;

  if v_event.status = 'live' and v_event.ends_at > now() then
    return v_event;
  end if;

  if v_event.status <> 'setup' or v_event.ends_at <= now() then
    raise exception 'this event has already ended' using errcode = 'P0002';
  end if;

  return public.open_event(p_event_id);
end;
$$;

-- The clock's tap. Every event whose start has come and whose end has not is
-- started exactly as the host would have. An event that is already over is
-- left alone — develop_expired_events() takes it straight to developed.
-- skip locked: a host tapping "Start" in the same second is not waited for.
-- One event failing does not hold up the others.
create function public.start_due_events()
returns integer
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_id    uuid;
  v_count integer := 0;
begin
  for v_id in
    select e.id
      from public.events e
     where e.status = 'setup'
       and e.starts_at <= now()
       and e.ends_at > now()
     order by e.starts_at
     for update skip locked
  loop
    begin
      perform public.open_event(v_id);
      v_count := v_count + 1;
    exception
      when others then
        raise warning 'start_due_events: event % was not started (%)', v_id, sqlerrm;
    end;
  end loop;

  return v_count;
end;
$$;

-- ---------------------------------------------------------------------------
-- The host's choice
-- ---------------------------------------------------------------------------

-- p_starts_at NULL: no automatic start (the host taps). Otherwise in the future
-- and before the end. Only while the event waits in setup.
--   hint 'event_closed'  the event has started or is over
--   hint 'past'          the time is not in the future
--   hint 'after_end'     the time is not before ends_at
create function public.set_event_start(p_event_id uuid, p_starts_at timestamptz)
returns public.events
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_event public.events%rowtype;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select * into v_event from public.events where id = p_event_id for update;

  if not found or v_event.host_id <> auth.uid() then
    raise exception 'only the host can change this' using errcode = '42501';
  end if;

  if v_event.status <> 'setup' or v_event.ends_at <= now() then
    raise exception 'the event has started or is over'
      using errcode = 'P0001', hint = 'event_closed';
  end if;

  if p_starts_at is not null then
    if p_starts_at <= now() then
      raise exception 'that starting time has already passed'
        using errcode = 'P0001', hint = 'past';
    end if;

    if p_starts_at >= v_event.ends_at then
      raise exception 'the event must start before it ends'
        using errcode = 'P0001', hint = 'after_end';
    end if;
  end if;

  update public.events set starts_at = p_starts_at where id = p_event_id
  returning * into v_event;

  return v_event;
end;
$$;

-- The end may not move in front of a planned start. Otherwise as before.
--   new: hint 'before_start'
create or replace function public.set_event_end(p_event_id uuid, p_ends_at timestamptz)
returns public.events
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_event public.events%rowtype;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select * into v_event from public.events where id = p_event_id for update;

  if not found or v_event.host_id <> auth.uid() then
    raise exception 'only the host can change this' using errcode = '42501';
  end if;

  if v_event.status = 'developed' or v_event.ends_at <= now() then
    raise exception 'the event is over' using errcode = 'P0001', hint = 'event_closed';
  end if;

  if p_ends_at is null or p_ends_at <= now() then
    raise exception 'that ending time has already passed' using errcode = 'P0001', hint = 'past';
  end if;

  if p_ends_at > now() + make_interval(days => public.max_event_days()) then
    raise exception 'an event can run for at most % days', public.max_event_days()
      using errcode = 'P0001', hint = 'too_far';
  end if;

  -- new
  if v_event.status = 'setup'
     and v_event.starts_at is not null
     and p_ends_at <= v_event.starts_at then
    raise exception 'the event must end after it starts'
      using errcode = 'P0001', hint = 'before_start';
  end if;

  update public.events set ends_at = p_ends_at where id = p_event_id
  returning * into v_event;

  -- The "an hour left" reminder belongs to the old end. If the new one is
  -- further away than the reminder's lead, it is due again.
  if p_ends_at > now() + public.reminder_lead() then
    delete from public.notifications
     where event_id = p_event_id and kind = 'ending_soon';
  end if;

  return v_event;
end;
$$;

-- ---------------------------------------------------------------------------
-- The invitation says when it starts
-- ---------------------------------------------------------------------------

-- A new column in the result, so the function is dropped and made again. The
-- existing fields keep their names and order; clients read them by name.
drop function public.invite_preview(text);
create function public.invite_preview(p_invite_code text)
returns table (
  event_id           uuid,
  name               text,
  host_name          text,
  look               text,
  cover              text,
  ends_at            timestamptz,
  roll_size          integer,
  status             text,
  reveal_mode        text,
  reveal_delay_hours integer,
  starts_at          timestamptz
)
language sql stable security definer set search_path = ''
as $$
  select e.id, e.name,
         (select m.display_name from public.event_members m
           where m.event_id = e.id and m.user_id = e.host_id),
         e.look::text, e.cover, e.ends_at, e.roll_size, e.status::text,
         e.reveal_mode, e.reveal_delay_hours, e.starts_at
    from public.events e
   where auth.uid() is not null
     and e.invite_code = upper(trim(p_invite_code))
   limit 1;
$$;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------

revoke all on function
  public.open_event(uuid),
  public.start_due_events(),
  public.set_event_start(uuid, timestamptz),
  public.invite_preview(text)
from public, anon, authenticated;

grant execute on function public.set_event_start(uuid, timestamptz) to authenticated;
grant execute on function public.invite_preview(text) to authenticated;
grant execute on function public.start_due_events() to service_role;

-- ---------------------------------------------------------------------------
-- The clock
-- ---------------------------------------------------------------------------

do $$
begin
  create extension if not exists pg_cron;

  if exists (select 1 from cron.job where jobname = 'start-due-events') then
    perform cron.unschedule('start-due-events');
  end if;

  perform cron.schedule(
    'start-due-events',
    '* * * * *',
    $cron$select public.start_due_events()$cron$
  );
exception
  when others then
    raise notice
      'pg_cron unavailable (%): start_due_events() exists but nothing calls it. '
      'Events with a starts_at wait for the host''s tap.', sqlerrm;
end;
$$;
