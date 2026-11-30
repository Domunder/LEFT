-- Creator codes (decided 2026-11-30).
--
-- A creator or a photographer gets a code ("ANNA200"). A host types it on
-- 05.1 when creating an event:
--
--   * the event remembers the code, paid or free — so the operator sees every
--     host a creator brought, not only the buyers;
--   * a paid event costs 25% less. A store cannot lower a price on request, so
--     the discount is a product of its own per tier: left_small_c25,
--     left_medium_c25, left_large_c25, left_unlimited_c25. Same group, lower
--     price, set in the stores;
--   * the creator is owed a share of what the event's purchases bring in
--     (creator_codes.commission_percent). The operator pays it by hand from
--     creator_code_summary.
--
-- THE RULE THAT KEEPS IT HONEST: a discounted purchase can only ever be spent
-- on an event that carries a code with that discount. It is a trigger on the
-- ledger, so it holds for every door that spends a purchase (create_event(),
-- set_event_plan()), now and later. A modified client that buys the cheaper
-- product without a code has bought something it cannot use.
--
-- The discount applies when the event is created. A later plan change
-- (set_event_plan()) is sold at the list price; it still counts for the
-- creator's share.
--
-- Codes are added by the operator with SQL (service role); no client reads or
-- writes the table.

-- ---------------------------------------------------------------------------
-- The codes
-- ---------------------------------------------------------------------------

create table public.creator_codes (
  -- What the host types. Upper case, letters and digits.
  code               text primary key
                     constraint creator_codes_code_check check (code ~ '^[A-Z0-9]{3,20}$'),
  creator_name       text not null,
  kind               text not null default 'creator'
                     constraint creator_codes_kind_check check (kind in ('creator', 'photographer')),
  -- How to reach and pay them. Free text, for the operator only.
  contact            text,
  -- 25 or nothing: there is one discounted product per tier.
  discount_percent   integer not null default 25
                     constraint creator_codes_discount_check check (discount_percent in (0, 25)),
  -- Of what LEFT receives from a sale, after the store's cut.
  commission_percent integer not null default 50
                     constraint creator_codes_commission_check check (commission_percent between 0 and 100),
  starts_at          timestamptz not null default now(),
  -- The end of the deal: null for open-ended. A code past its end is refused
  -- on 05.1; events that already carry it keep it.
  ends_at            timestamptz,
  active             boolean not null default true,
  created_at         timestamptz not null default now()
);

comment on table public.creator_codes is
  'Referral codes for creators and photographers. Operator-managed; no client access.';

alter table public.creator_codes enable row level security;
revoke all on public.creator_codes from public, anon, authenticated;
grant select, insert, update, delete on public.creator_codes to service_role;

alter table public.events
  add column creator_code text references public.creator_codes (code) on update cascade;

comment on column public.events.creator_code is
  'The creator code the host typed at creation, if any. Written only by create_event().';

create index events_creator_code_idx on public.events (creator_code)
  where creator_code is not null;

-- ---------------------------------------------------------------------------
-- Discounted products
-- ---------------------------------------------------------------------------

-- The discount a product carries: 25 for left_*_c25, 0 for everything else.
create function public.product_discount(p_product_id text)
returns integer
language sql immutable set search_path = ''
as $$
  select case when p_product_id like 'left\_%\_c25' then 25 else 0 end;
$$;

-- A tier's product at a discount. The product itself for 0 or an unknown one.
create function public.discount_product(p_product_id text, p_percent integer)
returns text
language sql immutable set search_path = ''
as $$
  select case
    when p_percent = 25
     and p_product_id in ('left_small', 'left_medium', 'left_large', 'left_unlimited')
    then p_product_id || '_c25'
    else p_product_id
  end;
$$;

-- A discounted product unlocks the group its tier does.
create or replace function public.unlock_max_members(p_product_id text)
returns integer
language sql immutable set search_path = ''
as $$
  select case p_product_id
    when 'left_small' then 50
    when 'left_medium' then 100
    when 'left_large' then 150
    when 'left_unlimited' then 200
    when 'left_small_c25' then 50
    when 'left_medium_c25' then 100
    when 'left_large_c25' then 150
    when 'left_unlimited_c25' then 200
    else null
  end;
$$;

-- The price list's shape, with the discounts a code can carry.
create or replace function public.pricing()
returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'free_max_members', public.free_max_members(),
    'discounts', jsonb_build_array(25),
    'tiers', (
      select jsonb_agg(jsonb_build_object(
               'product', public.tier_product(t),
               'max_members', public.unlock_max_members(public.tier_product(t)),
               'level', public.tier_level(t)
             ) order by t)
        from generate_series(1, 4) as t
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- The check on 05.1
-- ---------------------------------------------------------------------------

-- Is this a code a host can use today? One row when it is, none when not —
-- unknown, switched off, not started or past its end all look the same.
create function public.check_creator_code(p_code text)
returns table (code text, discount_percent integer)
language sql stable security definer set search_path = ''
as $$
  select c.code, c.discount_percent
    from public.creator_codes c
   where auth.uid() is not null
     and c.code = upper(trim(p_code))
     and c.active
     and c.starts_at <= now()
     and (c.ends_at is null or c.ends_at > now());
$$;

-- ---------------------------------------------------------------------------
-- A discounted purchase needs a code
-- ---------------------------------------------------------------------------

create function public.purchases_guard_discount()
returns trigger
language plpgsql set search_path = ''
as $$
declare
  v_discount integer := public.product_discount(new.product_id);
begin
  if v_discount > 0 and new.consumed_by_event_id is not null then
    if not exists (
      select 1
        from public.events e
        join public.creator_codes c on c.code = e.creator_code
       where e.id = new.consumed_by_event_id
         and c.discount_percent = v_discount
    ) then
      raise exception 'a discounted purchase needs an event with a code'
        using errcode = 'P0001', hint = 'code_required';
    end if;
  end if;

  return new;
end;
$$;

create trigger purchases_guard_discount
  before insert or update of consumed_by_event_id on public.purchases
  for each row execute function public.purchases_guard_discount();

-- ---------------------------------------------------------------------------
-- create_event() with the code
-- ---------------------------------------------------------------------------

-- A new signature, so the old one goes; the body is the same as before apart
-- from the marked lines.
--
-- p_creator_code is stored when it is a code that is usable today, and
-- dropped silently otherwise: 05.1 checked it a moment ago, and a typo must
-- not stop an event from being made. The one case where it matters — a
-- discounted purchase — is refused as 'unsettled' like any purchase that does
-- not cover the event, and stays unspent.
drop function public.create_event(
  text, public.event_type, public.film_look, timestamptz, integer, integer, text, integer
);

create function public.create_event(
  p_name               text,
  p_event_type         public.event_type,
  p_look               public.film_look,
  p_ends_at            timestamptz,
  p_max_members        integer,
  p_roll_size          integer,
  p_transaction_id     text default null,
  p_missions_per_guest integer default null,
  p_creator_code       text default null
)
returns public.events
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user      uuid := auth.uid();
  v_anonymous boolean;
  v_purchase  public.purchases%rowtype;
  v_event     public.events%rowtype;
  v_code      text;      -- new
  v_discount  integer;   -- new
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select u.is_anonymous into v_anonymous from auth.users u where u.id = v_user;

  if coalesce(v_anonymous, false) then
    raise exception 'hosting an event requires a full account'
      using errcode = '42501', hint = 'anonymous';
  end if;

  if p_ends_at <= now() then
    raise exception 'that ending time has already passed' using errcode = 'P0001';
  end if;

  if p_ends_at > now() + make_interval(days => public.max_event_days()) then
    raise exception 'an event can run for at most % days', public.max_event_days()
      using errcode = 'P0001';
  end if;

  if p_max_members is null or p_max_members < 2 or p_max_members > public.max_event_members() then
    raise exception 'invalid group size' using errcode = '22023';
  end if;

  if p_roll_size is not null and p_roll_size not in (5, 10, 16, 24, 36) then
    raise exception 'invalid roll size' using errcode = '22023';
  end if;

  if p_missions_per_guest is not null and p_missions_per_guest not between 1 and 3 then
    raise exception 'missions per guest must be between 1 and 3' using errcode = '22023';
  end if;

  -- new: the code, when it is usable today.
  select c.code, c.discount_percent into v_code, v_discount
    from public.check_creator_code(p_creator_code) c;

  if p_roll_size is null or p_max_members > public.free_max_members() then
    select * into v_purchase
      from public.purchases
     where user_id = v_user
       and consumed_at is null
       and max_members >= p_max_members
       -- new: a discounted purchase only with a code that carries its discount.
       and public.product_discount(product_id) in (0, coalesce(v_discount, 0))
     order by (store_transaction_id is distinct from p_transaction_id), purchased_at
     for update skip locked
     limit 1;

    if not found then
      raise exception 'no unspent purchase covers this event'
        using errcode = 'P0002', hint = 'unsettled';
    end if;
  end if;

  insert into public.events
    (host_id, name, event_type, look, ends_at, max_members, roll_size, missions_per_guest,
     creator_code)   -- new
  values
    (v_user, trim(p_name), p_event_type, p_look, p_ends_at, p_max_members, p_roll_size,
     p_missions_per_guest, v_code)
  returning * into v_event;

  if v_event.missions_per_guest is not null then
    perform public.seed_missions(v_event.id, v_event.missions_per_guest);
  end if;

  if v_purchase.id is not null then
    update public.purchases
       set consumed_at = now(), consumed_by_event_id = v_event.id
     where id = v_purchase.id;
  end if;

  return v_event;
end;
$$;

-- ---------------------------------------------------------------------------
-- What the operator reads
-- ---------------------------------------------------------------------------

-- A product's US list price in cents, for the estimate below. The amounts
-- charged are the stores'; a discounted product is taken as 25% off its tier.
create function public.product_list_cents(p_product_id text)
returns integer
-- Definer: it reads the tier functions, which the service role may not call.
language sql immutable security definer set search_path = ''
as $$
  select case
    when p_product_id in ('left_small', 'left_medium', 'left_large', 'left_unlimited')
      then 1000 * public.tier_level(public.group_tier(public.unlock_max_members(p_product_id))) - 1
    when public.product_discount(p_product_id) = 25
      then round(0.75 * (1000 * public.tier_level(
             public.group_tier(public.unlock_max_members(p_product_id))) - 1))::integer
    when public.upgrade_tier_steps(p_product_id) is not null
      then 1000 * public.upgrade_tier_steps(p_product_id) - 1
    else null
  end;
$$;

-- Every purchase spent on an event that carries a code.
create view public.creator_code_sales
with (security_invoker = true)
as
  select c.code,
         c.creator_name,
         c.kind,
         c.commission_percent,
         e.id            as event_id,
         e.name          as event_name,
         e.host_id,
         e.created_at    as event_created_at,
         p.product_id,
         p.environment,
         p.store,
         p.purchased_at,
         public.product_list_cents(p.product_id) as list_cents,
         -- 85% is what a store pays out under its small-business rate. A US
         -- estimate: the real figure is in the store's own reports.
         round(public.product_list_cents(p.product_id) * 0.85 * c.commission_percent / 100.0)::integer
           as estimated_commission_cents
    from public.purchases p
    join public.events e on e.id = p.consumed_by_event_id
    join public.creator_codes c on c.code = e.creator_code;

-- Per code and month: the hosts it brought and what is owed, real money only.
create view public.creator_code_summary
with (security_invoker = true)
as
  select c.code,
         c.creator_name,
         c.kind,
         m.month,
         (select count(*) from public.events e
           where e.creator_code = c.code
             and date_trunc('month', e.created_at) = m.month) as events_created,
         (select count(distinct e.host_id) from public.events e
           where e.creator_code = c.code
             and date_trunc('month', e.created_at) = m.month) as hosts,
         (select count(*) from public.creator_code_sales s
           where s.code = c.code and s.environment = 'PRODUCTION'
             and date_trunc('month', s.purchased_at) = m.month) as sales,
         coalesce((select sum(s.estimated_commission_cents) from public.creator_code_sales s
           where s.code = c.code and s.environment = 'PRODUCTION'
             and date_trunc('month', s.purchased_at) = m.month), 0) / 100.0
           as estimated_commission_usd
    from public.creator_codes c
    cross join lateral (
      select distinct date_trunc('month', e.created_at) as month
        from public.events e
       where e.creator_code = c.code
    ) m;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------

revoke all on function
  public.product_discount(text),
  public.discount_product(text, integer),
  public.check_creator_code(text),
  public.purchases_guard_discount(),
  public.product_list_cents(text),
  public.create_event(text, public.event_type, public.film_look, timestamptz, integer, integer, text, integer, text)
from public, anon, authenticated;

grant execute on function public.check_creator_code(text) to authenticated;
grant execute on function
  public.create_event(text, public.event_type, public.film_look, timestamptz, integer, integer, text, integer, text)
to authenticated;

revoke all on public.creator_code_sales, public.creator_code_summary from public, anon, authenticated;
grant select on public.creator_code_sales, public.creator_code_summary to service_role;
grant execute on function
  public.product_discount(text),
  public.discount_product(text, integer),
  public.product_list_cents(text)
to service_role;
