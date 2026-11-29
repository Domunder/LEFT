-- Photo privacy (2026-11-29, the user, after ONCE's "Guests can view / Host
-- only"): the host decides WHO sees everyone's photos.
--
--   'everyone'  every member, once the photos are revealed — what LEFT always
--               did, and the default
--   'host'      only the host; a guest only ever sees their own photos
--
-- The host may change it at any time, in both directions (the user's
-- decision, knowing that opening up shows photos guests took while it was
-- closed).
--
-- Enforced where the reveal is: in is_event_revealed(), which every read
-- policy on photos, the bucket and the mission cards already asks, and which
-- report_photo() asks too. From here on it reads "the CALLER may see
-- everyone's photos": the reveal has come AND (everyone may look, or the
-- caller is the host). The guest book is not part of it.

alter table public.events
  add column photo_access text not null default 'everyone'
    constraint events_photo_access_check check (photo_access in ('everyone', 'host'));

comment on column public.events.photo_access is
  'Who sees everyone''s photos once revealed: everyone (default) or host.';

-- Not writable by clients: no column grant. set_event_photo_access() is the door.

create or replace function public.is_event_revealed(p_event_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.events e
     where e.id = p_event_id
       and (e.photo_access = 'everyone' or e.host_id = auth.uid())
       and case e.reveal_mode
             when 'live' then e.status <> 'setup'
             when 'delayed' then
               (e.status = 'developed' or e.ends_at <= now())
               and e.ends_at + make_interval(hours => e.reveal_delay_hours) <= now()
             else e.status = 'developed' or e.ends_at <= now()
           end
  );
$$;

create function public.set_event_photo_access(p_event_id uuid, p_access text)
returns public.events
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_event public.events%rowtype;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if p_access is null or p_access not in ('everyone', 'host') then
    raise exception 'unknown photo access' using errcode = '22023', hint = 'access';
  end if;

  update public.events e
     set photo_access = p_access
   where e.id = p_event_id and e.host_id = auth.uid()
  returning * into v_event;

  if not found then
    raise exception 'only the host can change this' using errcode = '42501';
  end if;

  return v_event;
end;
$$;

revoke all on function public.set_event_photo_access(uuid, text) from public, anon;
grant execute on function public.set_event_photo_access(uuid, text) to authenticated;

-- The gallery before the reveal hands every member the smudges of everyone's
-- photos. In a host-only event a guest gets their own rows and nothing else:
-- no smudge, no author, no count of what the others took.
create or replace function public.event_gallery(p_event_id uuid)
returns table (
  id        uuid,
  user_id   uuid,
  width     integer,
  height    integer,
  blurhash  text,
  status    public.photo_status,
  taken_at  timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  v_all boolean;
begin
  if auth.uid() is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;
  if not public.is_event_member(p_event_id, auth.uid()) then
    raise exception 'not a member' using errcode = '42501';
  end if;

  select e.photo_access = 'everyone' or e.host_id = auth.uid()
    into v_all
    from public.events e
   where e.id = p_event_id;

  return query
    select p.id, p.user_id, p.width, p.height, p.blurhash, p.status, p.taken_at
      from public.photos p
     where p.event_id = p_event_id
       and p.status <> 'failed'
       and (coalesce(v_all, false) or p.user_id = auth.uid())
     order by p.taken_at desc, p.id;
end;
$$;
