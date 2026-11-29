-- The guest book: one polaroid and one note per guest (2026-11-29, the user),
-- where it was any three entries. A polaroid is an entry with a picture (with
-- or without words on it); a note is an entry without one.
--
-- `guestbook_limit()` stays as the total (now 2) for anything that reads it;
-- the judge is the per-kind count in `add_guestbook_entry()`. Entries made
-- under the old rule stay: someone with two polaroids simply cannot add a
-- third. The refusal keeps its hint, `guestbook_full`.

create or replace function public.guestbook_limit()
returns integer language sql immutable set search_path = ''
as $$ select 2 $$;

create or replace function public.add_guestbook_entry(
  p_event_id  uuid,
  p_entry_id  uuid,
  p_note      text default null,
  p_has_photo boolean default false
)
returns public.guestbook_entries
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  v_note  text := nullif(btrim(coalesce(p_note, '')), '');
  v_photo boolean := coalesce(p_has_photo, false);
  v_entry public.guestbook_entries%rowtype;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  if p_entry_id is null then
    raise exception 'an entry needs an id' using errcode = '22023';
  end if;

  -- The member row is the lock: two entries sent at once are counted in turn.
  perform 1 from public.event_members m
    where m.event_id = p_event_id and m.user_id = v_user
    for update;
  if not found then
    raise exception 'not a member of this event' using errcode = '42501';
  end if;

  -- A retry of an entry that already exists is that entry.
  select * into v_entry from public.guestbook_entries g where g.id = p_entry_id;
  if found then
    if v_entry.user_id <> v_user or v_entry.event_id <> p_event_id then
      raise exception 'an entry needs an id' using errcode = '22023';
    end if;
    return v_entry;
  end if;

  if not (select e.guestbook from public.events e where e.id = p_event_id) then
    raise exception 'the guest book is off' using errcode = 'P0001', hint = 'guestbook_off';
  end if;

  if v_note is null and not v_photo then
    raise exception 'an entry needs a photo or a note' using errcode = '22023', hint = 'empty';
  end if;

  if char_length(v_note) > public.guestbook_note_max() then
    raise exception 'the note is too long' using errcode = '22023', hint = 'note_too_long';
  end if;

  -- One of each kind.
  if exists (select 1 from public.guestbook_entries g
              where g.event_id = p_event_id and g.user_id = v_user
                and g.has_photo = v_photo) then
    raise exception 'the guest book is full for you' using errcode = 'P0001', hint = 'guestbook_full';
  end if;

  insert into public.guestbook_entries (id, event_id, user_id, note, has_photo, status)
  values (p_entry_id, p_event_id, v_user, v_note, v_photo,
          case when v_photo then 'pending' else 'ready' end)
  returning * into v_entry;

  return v_entry;
end;
$$;
