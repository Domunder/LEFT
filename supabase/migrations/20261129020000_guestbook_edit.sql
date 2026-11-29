-- The guest book: an entry's author can change what they wrote (2026-11-29,
-- the user: "let people who add guestbook entries edit them later").
--
-- Only the words. The picture stays: a different one is "delete and add
-- again". A note without a picture cannot be emptied — that is a delete — and
-- a polaroid's note can be removed. The same length limit as on adding.
--
-- Not tied to the event's state: entries are added and edited before, during
-- and after the event (add_guestbook_entry() never asked either), for as long
-- as the host leaves the guest book on.

create function public.edit_guestbook_entry(p_entry_id uuid, p_note text)
returns public.guestbook_entries
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user  uuid := auth.uid();
  v_note  text := nullif(btrim(coalesce(p_note, '')), '');
  v_entry public.guestbook_entries%rowtype;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select * into v_entry from public.guestbook_entries g
   where g.id = p_entry_id and g.user_id = v_user
   for update;
  if not found then
    raise exception 'entry not found' using errcode = 'P0002', hint = 'not_found';
  end if;

  if not (select e.guestbook from public.events e where e.id = v_entry.event_id) then
    raise exception 'the guest book is off' using errcode = 'P0001', hint = 'guestbook_off';
  end if;

  if v_note is null and not v_entry.has_photo then
    raise exception 'an entry needs a photo or a note' using errcode = '22023', hint = 'empty';
  end if;

  if char_length(v_note) > public.guestbook_note_max() then
    raise exception 'the note is too long' using errcode = '22023', hint = 'note_too_long';
  end if;

  update public.guestbook_entries g
     set note = v_note
   where g.id = p_entry_id
  returning * into v_entry;

  return v_entry;
end;
$$;

revoke all on function public.edit_guestbook_entry(uuid, text) from public, anon;
grant execute on function public.edit_guestbook_entry(uuid, text) to authenticated;
