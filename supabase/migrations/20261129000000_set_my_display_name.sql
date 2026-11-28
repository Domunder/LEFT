-- ============================================================================
-- A member changes their own name (1.3.0, 2026-11-29: "Your name" on 20)
--
-- The name a group sees lives on the roster (`event_members.display_name`),
-- written when someone joins or creates an event. Clients cannot update that
-- table, so a name changed in the account's metadata never reached the events
-- the person was already in. This is the door: it rewrites the caller's own
-- roster rows, in every event, and nothing else. The account's metadata is
-- written by the client through Auth, as before.
-- ============================================================================

create function public.set_my_display_name(p_name text)
returns void
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_name text := btrim(coalesce(p_name, ''));
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  -- The roster's own check: char_length(display_name) between 1 and 60.
  if char_length(v_name) not between 1 and 60 then
    raise exception 'a name has 1 to 60 characters'
      using errcode = '22023', hint = 'name_length';
  end if;

  update public.event_members m
     set display_name = v_name
   where m.user_id = auth.uid()
     and m.display_name is distinct from v_name;
end;
$$;

revoke all on function public.set_my_display_name(text) from public, anon;
grant execute on function public.set_my_display_name(text) to authenticated;
