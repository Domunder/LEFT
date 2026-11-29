-- 2026-11-28: Sophie & Jan becomes the live wedding, Clara & Ben a developed one.
begin;

-- Sophie & Jan: live until Fri 5 Dec 23:00, photos taken over the last four hours.
update public.events
   set status = 'live', developed_at = null, ends_at = '2026-12-05T23:00:00+01:00', created_at = now() - interval '14 days'
 where id = '234662d8-8842-45e8-a661-2c5541ae3f36';
with o as (select id, row_number() over (order by taken_at) rn, count(*) over () n from public.photos where event_id = '234662d8-8842-45e8-a661-2c5541ae3f36')
update public.photos p
   set taken_at = now() - (o.n - o.rn) * interval '13 minutes' - interval '4 minutes',
       created_at = now() - (o.n - o.rn) * interval '13 minutes' - interval '4 minutes'
  from o where p.id = o.id;
update public.event_members set joined_at = now() - interval '5 hours' + (random() * interval '40 minutes') where event_id = '234662d8-8842-45e8-a661-2c5541ae3f36';

-- Clara & Ben: developed on Sun 9 Nov, shot on Sat 8 Nov. No push: the
-- trigger's outbox row is removed in the same transaction.
update public.events
   set status = 'developed', ends_at = '2026-11-09T03:00:00+01:00', developed_at = '2026-11-09T03:00:00+01:00', created_at = '2026-10-25T10:00:00+01:00'
 where id = 'dad3124a-2426-48f9-90a9-e62372393988';
delete from public.notifications where event_id = 'dad3124a-2426-48f9-90a9-e62372393988';
with o as (select id, row_number() over (order by taken_at) rn from public.photos where event_id = 'dad3124a-2426-48f9-90a9-e62372393988')
update public.photos p
   set taken_at = timestamptz '2026-11-08T14:00:00+01:00' + o.rn * interval '17 minutes',
       created_at = timestamptz '2026-11-08T14:00:00+01:00' + o.rn * interval '17 minutes'
  from o where p.id = o.id;
update public.event_members set joined_at = '2026-11-08T13:20:00+01:00' where event_id = 'dad3124a-2426-48f9-90a9-e62372393988';

commit;
