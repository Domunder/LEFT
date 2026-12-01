-- Pricing, third version (decided 2026-12-01, replacing 2026-11-30's list
-- before it reached production).
--
-- The group has a price and the unlimited roll is an add-on of $9.99 on top of
-- any group:
--
--   guests        finite roll              with the unlimited roll
--   up to 25      free                     left_roll        $9.99
--   up to 50      left_50      $9.99       left_small       $19.99
--   up to 100     left_100     $19.99      left_medium      $29.99
--   up to 150     left_150     $39.99      left_large       $49.99
--   up to 200     left_200     $59.99      left_unlimited   $69.99
--   "unlimited"   left_500     $89.99      left_500_roll    $99.99
--
-- "Unlimited guests" is a group of max_event_members() = 500: a fair-use
-- ceiling, as unlimited_roll_cap() is for the roll.
--
-- A store cannot sell "a tier plus an add-on" in one sheet, so every
-- combination is a product of its own. THE FOUR OLD IDS ARE THE COMBINATIONS
-- WITH THE UNLIMITED ROLL, and that is on purpose: a released app buys
-- left_small … left_unlimited for "this group, any roll", and under this list
-- each of them still covers exactly that. An old app can therefore never take
-- money for something this server then refuses.
--
-- EVERYTHING IS COUNTED IN LEVELS OF $10 OF LIST PRICE. A plan needs
-- group_level() + 1 for the unlimited roll; a product is worth
-- product_level(); an upgrade (left_upgrade_10 … _90) adds its levels. The
-- "tier" functions of the two earlier versions are gone.
--
-- EVENTS THAT EXIST KEEP WHAT THEY HAVE: event_unlocked_level() is never less
-- than the level of the plan an event already has.

-- ---------------------------------------------------------------------------
-- The ceiling
-- ---------------------------------------------------------------------------

create or replace function public.max_event_members() returns integer
language sql immutable set search_path = '' as $$ select 500 $$;

-- ---------------------------------------------------------------------------
-- Products
-- ---------------------------------------------------------------------------

-- A product without its creator discount: left_100_c25 -> left_100.
create function public.base_product(p_product_id text)
returns text
language sql immutable set search_path = ''
as $$ select regexp_replace(p_product_id, '_c25$', '') $$;

-- The group an unlock product covers. NULL for anything else — which is how
-- the edge functions know a product is not an event unlock.
create or replace function public.unlock_max_members(p_product_id text)
returns integer
language sql immutable set search_path = ''
as $$
  select case public.base_product(p_product_id)
    when 'left_roll'      then 25
    when 'left_50'        then 50
    when 'left_small'     then 50
    when 'left_100'       then 100
    when 'left_medium'    then 100
    when 'left_150'       then 150
    when 'left_large'     then 150
    when 'left_200'       then 200
    when 'left_unlimited' then 200
    when 'left_500'       then 500
    when 'left_500_roll'  then 500
    else null
  end;
$$;

-- An unlock product's list price in levels of $10. NULL for anything else.
create function public.product_level(p_product_id text)
returns integer
language sql immutable set search_path = ''
as $$
  select case public.base_product(p_product_id)
    when 'left_roll'      then 1
    when 'left_50'        then 1
    when 'left_small'     then 2
    when 'left_100'       then 2
    when 'left_medium'    then 3
    when 'left_150'       then 4
    when 'left_large'     then 5
    when 'left_200'       then 6
    when 'left_unlimited' then 7
    when 'left_500'       then 9
    when 'left_500_roll'  then 10
    else null
  end;
$$;

-- What a group alone costs, in levels. 0 while it is free.
create function public.group_level(p_max_members integer)
returns integer
language sql immutable set search_path = ''
as $$
  select case
    when p_max_members <= public.free_max_members() then 0
    when p_max_members <= 50  then 1
    when p_max_members <= 100 then 2
    when p_max_members <= 150 then 4
    when p_max_members <= 200 then 6
    else 9
  end;
$$;

-- What the unlimited roll adds to any group.
create function public.roll_level() returns integer
language sql immutable set search_path = '' as $$ select 1 $$;

-- What a plan costs, in levels. p_roll_size NULL is the unlimited roll.
create function public.plan_level(p_max_members integer, p_roll_size integer)
returns integer
language sql immutable set search_path = ''
as $$
  select public.group_level(p_max_members)
       + case when p_roll_size is null then public.roll_level() else 0 end;
$$;

-- The product that buys a plan from nothing. NULL for a free plan.
create function public.plan_product(p_max_members integer, p_roll_size integer)
returns text
language sql immutable set search_path = ''
as $$
  select case
    when p_max_members <= public.free_max_members() then
      case when p_roll_size is null then 'left_roll' else null end
    when p_max_members <= 50  then case when p_roll_size is null then 'left_small'     else 'left_50'  end
    when p_max_members <= 100 then case when p_roll_size is null then 'left_medium'    else 'left_100' end
    when p_max_members <= 150 then case when p_roll_size is null then 'left_large'     else 'left_150' end
    when p_max_members <= 200 then case when p_roll_size is null then 'left_unlimited' else 'left_200' end
    else                           case when p_roll_size is null then 'left_500_roll'  else 'left_500' end
  end;
$$;

-- The dearest product a level pays for — what "this event has unlocked" is
-- called by. NULL for 0. Finite-roll products first, so a level reads as the
-- largest group it covers.
create function public.level_product(p_level integer)
returns text
language sql immutable set search_path = ''
as $$
  select case
    when p_level >= 10 then 'left_500_roll'
    when p_level >= 9  then 'left_500'
    when p_level >= 7  then 'left_unlimited'
    when p_level >= 6  then 'left_200'
    when p_level >= 5  then 'left_large'
    when p_level >= 4  then 'left_150'
    when p_level >= 3  then 'left_medium'
    when p_level >= 2  then 'left_100'
    when p_level >= 1  then 'left_50'
    else null
  end;
$$;

-- Any unlock product can be sold at a creator's discount.
create or replace function public.discount_product(p_product_id text, p_percent integer)
returns text
language sql immutable set search_path = ''
as $$
  select case
    when p_percent = 25
     and public.product_discount(p_product_id) = 0
     and public.product_level(p_product_id) is not null
    then p_product_id || '_c25'
    else p_product_id
  end;
$$;

-- ---------------------------------------------------------------------------
-- Upgrades
-- ---------------------------------------------------------------------------

-- An upgrade product -> how many levels it is worth: left_upgrade_10 … _90.
-- NULL for anything else, which is how the webhook knows a product is not an
-- upgrade.
create or replace function public.upgrade_tier_steps(p_product_id text)
returns integer
language sql immutable set search_path = ''
as $$
  select case
    when p_product_id ~ '^left_upgrade_[1-9]0$'
    then substring(p_product_id from '^left_upgrade_([1-9])0$')::integer
    else null
  end;
$$;

alter table public.purchases
  drop constraint purchases_upgrade_steps_check,
  add constraint purchases_upgrade_steps_check check (upgrade_steps between 1 and 9);

-- What to buy to lift an event that has paid from one level to another.
create function public.upgrade_level_product(p_from_level integer, p_to_level integer)
returns text
language sql immutable set search_path = ''
as $$
  select case
    when p_to_level <= p_from_level then null
    else 'left_upgrade_' || (10 * (p_to_level - p_from_level))::text
  end;
$$;

-- ---------------------------------------------------------------------------
-- What an event has
-- ---------------------------------------------------------------------------

-- What the ledger says an event paid for, in levels: its unlock plus its
-- upgrades. Internal. An upgrade without an unlock is worth nothing
-- (set_event_plan() never attaches one).
create function public.event_paid_level(p_event_id uuid)
returns integer
language sql stable security definer set search_path = ''
as $$
  select case
    when u.level is null then 0
    else u.level + coalesce((
           select sum(p.upgrade_steps)::integer
             from public.purchases p
            where p.consumed_by_event_id = p_event_id and p.upgrade_steps is not null
         ), 0)
  end
    from (
      select (
        -- A product this list does not name (none exists) counts as its group
        -- with the unlimited roll, which is what every purchase before this
        -- list bought.
        select coalesce(public.product_level(p.product_id),
                        public.plan_level(p.max_members, null))
          from public.purchases p
         where p.consumed_by_event_id = p_event_id and p.upgrade_steps is null
         limit 1
      ) as level
    ) u;
$$;

-- The level an event may use without paying again: what it paid for, and
-- never less than the plan it already has (which a door let it have).
create function public.event_unlocked_level(p_event_id uuid)
returns integer
language sql stable security definer set search_path = ''
as $$
  select greatest(
           public.plan_level(e.max_members, e.roll_size),
           public.event_paid_level(e.id)
         )
    from public.events e
   where e.id = p_event_id;
$$;

-- ---------------------------------------------------------------------------
-- create_event(): the claim asks for levels
-- ---------------------------------------------------------------------------

-- The body of 20261130010000_creator_codes.sql; only the marked lines differ.
create or replace function public.create_event(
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
  v_code      text;
  v_discount  integer;
  v_needed    integer;   -- new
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

  select c.code, c.discount_percent into v_code, v_discount
    from public.check_creator_code(p_creator_code) c;

  -- new: what the plan costs, in levels. Was: "the roll is unlimited or the
  -- group is larger than the free one", and a purchase covering the group.
  v_needed := public.plan_level(p_max_members, p_roll_size);

  if v_needed > 0 then
    select * into v_purchase
      from public.purchases
     where user_id = v_user
       and consumed_at is null
       and upgrade_steps is null
       and coalesce(public.product_level(product_id),
                    public.plan_level(max_members, null)) >= v_needed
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
     creator_code)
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
-- set_event_plan(): the same door, in levels
-- ---------------------------------------------------------------------------

-- The body of 20261128060000_event_plan.sql with levels for tiers. Hints as
-- there; 'payment_required' carries the plan's own product in DETAIL.
create or replace function public.set_event_plan(
  p_event_id       uuid,
  p_max_members    integer,
  p_roll_size      integer,
  p_transaction_id text default null
)
returns public.events
language plpgsql volatile security definer set search_path = ''
as $$
declare
  v_user     uuid := auth.uid();
  v_event    public.events%rowtype;
  v_purchase public.purchases%rowtype;
  v_members  integer;
  v_needed   integer;
  v_unlocked integer;
begin
  if v_user is null then
    raise exception 'not authenticated' using errcode = '42501';
  end if;

  select * into v_event from public.events where id = p_event_id for update;

  if not found or v_event.host_id <> v_user then
    raise exception 'only the host can change this' using errcode = '42501';
  end if;

  if v_event.demo is not null then
    raise exception 'a demo cannot be changed' using errcode = '42501', hint = 'demo';
  end if;

  if v_event.status = 'developed' or v_event.ends_at <= now() then
    raise exception 'the event is over' using errcode = 'P0001', hint = 'event_closed';
  end if;

  if p_max_members is null or p_max_members < 2 or p_max_members > public.max_event_members() then
    raise exception 'invalid group size' using errcode = '22023';
  end if;

  if p_roll_size is not null and p_roll_size not in (5, 10, 16, 24, 36) then
    raise exception 'invalid roll size' using errcode = '22023';
  end if;

  select count(*) into v_members from public.event_members m where m.event_id = p_event_id;

  if p_max_members < v_members then
    raise exception 'the group already has % people', v_members
      using errcode = 'P0001', hint = 'below_members';
  end if;

  if v_event.status <> 'setup' then
    if p_max_members < v_event.max_members then
      raise exception 'the group cannot get smaller once the event has started'
        using errcode = 'P0001', hint = 'shrink';
    end if;

    if (v_event.roll_size is null and p_roll_size is not null)
       or (p_roll_size is not null and p_roll_size < v_event.roll_size) then
      raise exception 'the roll cannot get smaller once the event has started'
        using errcode = 'P0001', hint = 'shrink';
    end if;
  end if;

  v_needed   := public.plan_level(p_max_members, p_roll_size);
  v_unlocked := public.event_unlocked_level(p_event_id);

  if v_needed > v_unlocked and p_transaction_id is not null then
    select * into v_purchase
      from public.purchases p
     where p.user_id = v_user and p.store_transaction_id = p_transaction_id
     for update;

    if not found then
      raise exception 'no such purchase in the ledger'
        using errcode = 'P0002', hint = 'unsettled';
    end if;

    if v_purchase.consumed_by_event_id is not distinct from p_event_id then
      -- Already spent on this event: a retry. It is counted in v_unlocked.
      null;
    elsif v_purchase.consumed_at is not null then
      raise exception 'that purchase has already been spent'
        using errcode = 'P0001', hint = 'purchase_spent';
    else
      if v_purchase.upgrade_steps is null then
        -- An unlock: only for an event that has none.
        if exists (
          select 1 from public.purchases p
           where p.consumed_by_event_id = p_event_id and p.upgrade_steps is null
        ) then
          raise exception 'this event already has its unlock; it needs an upgrade'
            using errcode = 'P0001', hint = 'wrong_product';
        end if;
      else
        -- An upgrade lifts a paid event. On an unpaid one it would be a discount.
        if not exists (
          select 1 from public.purchases p
           where p.consumed_by_event_id = p_event_id and p.upgrade_steps is null
        ) then
          raise exception 'an upgrade needs an event that was paid for'
            using errcode = 'P0001', hint = 'wrong_product';
        end if;
      end if;

      update public.purchases
         set consumed_at = now(), consumed_by_event_id = p_event_id
       where id = v_purchase.id;

      v_unlocked := public.event_unlocked_level(p_event_id);
    end if;
  end if;

  if v_needed > v_unlocked then
    -- Raising here also undoes the attach above: nothing is spent on a plan
    -- the purchase does not reach.
    raise exception 'this plan needs %', public.plan_product(p_max_members, p_roll_size)
      using errcode = 'P0001',
            hint = 'payment_required',
            detail = public.plan_product(p_max_members, p_roll_size);
  end if;

  update public.events
     set max_members = p_max_members, roll_size = p_roll_size
   where id = p_event_id
  returning * into v_event;

  return v_event;
end;
$$;

-- What a plan would cost this event. The three product columns as before; the
-- two levels are new, so a client can price the difference itself.
--   unlocked_product  what the event may use today, by its dearest product
--   required_product  the product that buys the plan from nothing
--   purchase_product  what to buy to get there (null = nothing): the plan's
--                     own product for an event that never paid, an upgrade
--                     for one that has
drop function public.event_plan_quote(uuid, integer, integer);

create function public.event_plan_quote(
  p_event_id    uuid,
  p_max_members integer,
  p_roll_size   integer
)
returns table (
  unlocked_product text,
  required_product text,
  purchase_product text,
  unlocked_level   integer,
  required_level   integer,
  paid             boolean
)
language sql stable security definer set search_path = ''
as $$
  select public.level_product(q.unlocked),
         public.plan_product(p_max_members, p_roll_size),
         case
           when q.needed <= q.unlocked then null
           when q.paid = 0 then public.plan_product(p_max_members, p_roll_size)
           else public.upgrade_level_product(q.unlocked, q.needed)
         end,
         q.unlocked,
         q.needed,
         q.paid > 0
    from (
      select public.event_unlocked_level(e.id) as unlocked,
             public.event_paid_level(e.id) as paid,
             public.plan_level(p_max_members, p_roll_size) as needed
        from public.events e
       where e.id = p_event_id
         and e.host_id = auth.uid()
    ) q;
$$;

-- ---------------------------------------------------------------------------
-- What the app shows
-- ---------------------------------------------------------------------------

-- The price list's shape. The amounts are the stores'. Definer, so the
-- functions it reads need no grants of their own.
--   tiers[]  one per paid group: its finite-roll product and level, and its
--            product with the unlimited roll
--   roll     the unlimited roll in a free group, and what it adds anywhere
create or replace function public.pricing()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'free_max_members', public.free_max_members(),
    'max_members', public.max_event_members(),
    'discounts', jsonb_build_array(25),
    'roll', jsonb_build_object(
      'product', public.plan_product(public.free_max_members(), null),
      'level', public.roll_level()
    ),
    'tiers', (
      select jsonb_agg(jsonb_build_object(
               'max_members', g,
               'level', public.group_level(g),
               'product', public.plan_product(g, 24),
               'roll_product', public.plan_product(g, null)
             ) order by g)
        from unnest(array[50, 100, 150, 200, public.max_event_members()]) as g
    )
  );
$$;

-- ---------------------------------------------------------------------------
-- What the operator reads
-- ---------------------------------------------------------------------------

-- A product's US list price in cents, for the commission estimate.
create or replace function public.product_list_cents(p_product_id text)
returns integer
language sql immutable security definer set search_path = ''
as $$
  select case
    when public.product_level(p_product_id) is not null
      then round((1000 * public.product_level(p_product_id) - 1)
                 * (100 - public.product_discount(p_product_id)) / 100.0)::integer
    when public.upgrade_tier_steps(p_product_id) is not null
      then 1000 * public.upgrade_tier_steps(p_product_id) - 1
    else null
  end;
$$;

-- ---------------------------------------------------------------------------
-- The tier functions are gone
-- ---------------------------------------------------------------------------

drop function public.event_unlocked_tier(uuid);
drop function public.event_paid_tier(uuid);
drop function public.upgrade_product(integer, integer);
drop function public.plan_tier(integer, integer);
drop function public.group_tier(integer);
drop function public.level_tier(integer);
drop function public.tier_level(integer);
drop function public.tier_product(integer);

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------

revoke all on function
  public.base_product(text),
  public.product_level(text),
  public.group_level(integer),
  public.roll_level(),
  public.plan_level(integer, integer),
  public.plan_product(integer, integer),
  public.level_product(integer),
  public.upgrade_level_product(integer, integer),
  public.event_paid_level(uuid),
  public.event_unlocked_level(uuid),
  public.event_plan_quote(uuid, integer, integer),
  public.pricing()
from public, anon, authenticated;

grant execute on function public.event_plan_quote(uuid, integer, integer) to authenticated;
grant execute on function public.pricing() to authenticated;

-- The edge functions ask what a product is worth before writing the ledger.
grant execute on function
  public.base_product(text),
  public.product_level(text)
to service_role;
