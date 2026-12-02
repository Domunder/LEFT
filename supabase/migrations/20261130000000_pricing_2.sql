-- Pricing, second version (decided 2026-11-30, replacing 2026-11-15's tiers).
--
--   up to 25 guests, a finite roll       free
--   up to 50 guests, any roll            left_small      $9.99
--   up to 100 guests, any roll           left_medium     $29.99
--   up to 150 guests, any roll           left_large      $39.99
--   up to 200 guests, any roll           left_unlimited  $49.99
--
-- The unlimited roll still needs a purchase in any group, so a group of up to
-- 25 on the unlimited roll buys left_small, as before.
--
-- The amounts live in the stores. What changes here:
--
--   1. free_max_members() is 25 (was 50). 25, not 24: it is one of the group
--      sizes 05.1 offers. create_event() and plan_tier() read the function, so
--      neither is touched.
--   2. Upgrades are priced by the difference between two tiers, and the tiers
--      are no longer evenly spaced ($20, $10, $10 apart). An upgrade is now
--      counted in LEVELS of $10 of list price:
--
--        tier   product          level
--        1      left_small       1
--        2      left_medium      3
--        3      left_large       4
--        4      left_unlimited   5
--
--      left_upgrade_10 / _20 / _30 / _40 lift an event by 1 / 2 / 3 / 4
--      levels. `purchases.upgrade_steps` keeps its name and now holds levels.
--      The old ids left_upgrade_5 / _15 never existed in a store; _10 changes
--      its worth from two tiers to one level, which is the same thing for the
--      only pair it is sold for (medium -> large, large -> unlimited).
--   3. event_plan_quote() sells an event that never paid the tier's own
--      product, also when its plan was free under the old rule.
--
-- EVENTS THAT EXIST KEEP WHAT THEY HAVE. event_unlocked_tier() is never less
-- than the plan an event already has, so a free event created with 26–50
-- guests stays as it is; it only pays when it grows.

create or replace function public.free_max_members() returns integer
language sql immutable set search_path = '' as $$ select 25 $$;

-- ---------------------------------------------------------------------------
-- Levels
-- ---------------------------------------------------------------------------

-- A tier's list price in units of $10. 0 for free and anything unknown.
create function public.tier_level(p_tier integer)
returns integer
language sql immutable set search_path = ''
as $$
  select case p_tier
    when 1 then 1
    when 2 then 3
    when 3 then 4
    when 4 then 5
    else 0
  end;
$$;

-- The highest tier a level pays for.
create function public.level_tier(p_level integer)
returns integer
language sql immutable set search_path = ''
as $$
  select coalesce(max(t), 0)
    from generate_series(1, 4) as t
   where public.tier_level(t) <= p_level;
$$;

-- An upgrade product -> how many levels it is worth. NULL for anything else,
-- which is how the webhook knows a product is not an upgrade.
create or replace function public.upgrade_tier_steps(p_product_id text)
returns integer
language sql immutable set search_path = ''
as $$
  select case p_product_id
    when 'left_upgrade_10' then 1
    when 'left_upgrade_20' then 2
    when 'left_upgrade_30' then 3
    when 'left_upgrade_40' then 4
    else null
  end;
$$;

-- What to buy to get from one tier to another. NULL when nothing is needed.
create or replace function public.upgrade_product(p_from_tier integer, p_to_tier integer)
returns text
language sql immutable set search_path = ''
as $$
  select case
    when p_to_tier <= p_from_tier then null
    when p_from_tier <= 0 then public.tier_product(p_to_tier)
    else 'left_upgrade_'
         || (10 * (public.tier_level(p_to_tier) - public.tier_level(p_from_tier)))::text
  end;
$$;

alter table public.purchases
  drop constraint purchases_upgrade_steps_check,
  add constraint purchases_upgrade_steps_check check (upgrade_steps between 1 and 4);

comment on column public.purchases.upgrade_steps is
  'For left_upgrade_* products: how many levels ($10 of list price, tier_level()) the purchase lifts an event. Null for an event unlock.';

-- What the ledger says an event paid for: its unlock, plus its upgrades.
-- Internal. An upgrade without an unlock is worth nothing (set_event_plan()
-- never attaches one).
create or replace function public.event_paid_tier(p_event_id uuid)
returns integer
language sql stable security definer set search_path = ''
as $$
  select case
    when u.tier is null then 0
    else public.level_tier(
           public.tier_level(u.tier)
           + coalesce((
               select sum(p.upgrade_steps)::integer
                 from public.purchases p
                where p.consumed_by_event_id = p_event_id and p.upgrade_steps is not null
             ), 0)
         )
  end
    from (
      select (
        select public.group_tier(p.max_members)
          from public.purchases p
         where p.consumed_by_event_id = p_event_id and p.upgrade_steps is null
         limit 1
      ) as tier
    ) u;
$$;

-- What a plan would cost this event. As before, with one change: an event
-- that never bought an unlock buys the needed tier's own product — also when
-- the plan it has was free under an older rule and counts as unlocked today.
-- (set_event_plan() refuses an upgrade on an event without an unlock.)
create or replace function public.event_plan_quote(
  p_event_id    uuid,
  p_max_members integer,
  p_roll_size   integer
)
returns table (unlocked_product text, required_product text, purchase_product text)
language sql stable security definer set search_path = ''
as $$
  select public.tier_product(q.unlocked),
         public.tier_product(q.needed),
         case
           when q.needed <= q.unlocked then null
           when q.paid = 0 then public.tier_product(q.needed)
           else public.upgrade_product(q.unlocked, q.needed)
         end
    from (
      select public.event_unlocked_tier(e.id) as unlocked,
             public.event_paid_tier(e.id) as paid,
             public.plan_tier(p_max_members, p_roll_size) as needed
        from public.events e
       where e.id = p_event_id
         and e.host_id = auth.uid()
    ) q;
$$;

-- ---------------------------------------------------------------------------
-- What the app shows
-- ---------------------------------------------------------------------------

-- The price list's shape, for the client: the free limit and each tier's
-- product, group and level. The amounts are the stores'; what an upgrade costs
-- an event is event_plan_quote()'s answer. A client that reads this follows a
-- later change without an update.
create function public.pricing()
returns jsonb
language sql stable set search_path = ''
as $$
  select jsonb_build_object(
    'free_max_members', public.free_max_members(),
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

revoke all on function
  public.tier_level(integer),
  public.level_tier(integer),
  public.pricing()
from public, anon, authenticated;

grant execute on function public.pricing() to authenticated;
-- pricing() is not security definer: what it calls must be callable too.
grant execute on function
  public.tier_level(integer),
  public.tier_product(integer),
  public.unlock_max_members(text)
to authenticated;
