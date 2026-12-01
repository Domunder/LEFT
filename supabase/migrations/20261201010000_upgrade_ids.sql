-- Upgrade products are named upgrade_10 … upgrade_90 (2026-12-01, the user,
-- while creating them in App Store Connect: without the left_ prefix).
--
-- The server sells the new ids and still understands the old spelling
-- (left_upgrade_10 … _90): left_upgrade_10 exists in App Store Connect from
-- the second price list and a product id can never be reused, so a purchase
-- of it must keep its worth.

-- An upgrade product -> how many levels it is worth. NULL for anything else,
-- which is how the webhook knows a product is not an upgrade.
create or replace function public.upgrade_tier_steps(p_product_id text)
returns integer
language sql immutable set search_path = ''
as $$
  select case
    when p_product_id ~ '^(left_)?upgrade_[1-9]0$'
    then substring(p_product_id from '^(?:left_)?upgrade_([1-9])0$')::integer
    else null
  end;
$$;

-- What to buy to lift an event that has paid from one level to another.
create or replace function public.upgrade_level_product(p_from_level integer, p_to_level integer)
returns text
language sql immutable set search_path = ''
as $$
  select case
    when p_to_level <= p_from_level then null
    else 'upgrade_' || (10 * (p_to_level - p_from_level))::text
  end;
$$;
