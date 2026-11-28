-- Changing the plan after creation (1.3.0): look, roll and group size.
--
-- Until now look, roll_size and max_members were fixed by create_event(). The
-- host's settings sheet changes them through three doors:
--
--   set_event_look()   the look, before the start only (it is baked into JPEGs)
--   set_event_plan()   group and roll; anything in setup, only upwards once live
--   event_plan_quote() what a plan would cost this event (nothing is changed)
--
-- THE PRICE stays here. A plan sits on a tier, by the same rule create_event()
-- applies (free_max_members(), unlock_max_members()):
--
--   0  up to 50 guests, a finite roll       free
--   1  up to 50 guests, the unlimited roll  left_small
--   2  up to 100 guests                     left_medium
--   3  up to 150 guests                     left_large
--   4  up to 200 guests                     left_unlimited
--
-- An event has unlocked the tier it paid for: the purchase create_event()
-- spent on it, plus upgrades. An upgrade pays the difference:
--
--   from free           the tier's own product (left_small … left_unlimited)
--   from a paid tier    left_upgrade_5 / _10 / _15 — one, two or three tiers up
--
-- The ledger records both. An upgrade row carries upgrade_steps and NO
-- max_members, which is what keeps create_event() from ever spending one on a
-- new event (its claim asks `max_members >= p_max_members`).

-- ---------------------------------------------------------------------------
-- The ledger learns about upgrades
-- ---------------------------------------------------------------------------

alter table public.purchases
  alter column max_members drop not null,
  add column upgrade_steps integer
    constraint purchases_upgrade_steps_check check (upgrade_steps between 1 and 3),
  -- A purchase is an event unlock or an upgrade, never both and never neither.
  add constraint purchases_one_grant_check
    check ((max_members is null) <> (upgrade_steps is null));

comment on column public.purchases.upgrade_steps is
  'For left_upgrade_* products: how many tiers the purchase lifts an event. Null for an event unlock.';

-- Was: one purchase per event. Now: one *unlock* per event, and any number of
-- upgrades beside it.
drop index public.purchases_one_per_event_idx;

create unique index purchases_one_unlock_per_event_idx
  on public.purchases (consumed_by_event_id)
  where consumed_by_event_id is not null and upgrade_steps is null;

create index purchases_event_idx
  on public.purchases (consumed_by_event_id)
  where consumed_by_event_id is not null;

-- ---------------------------------------------------------------------------
-- The tiers, one place each
-- ---------------------------------------------------------------------------

-- Tier -> the product that unlocks it from free. NULL for 0 and anything else.
create function public.tier_product(p_tier integer)
returns text
language sql immutable set search_path = ''
as $$
  select case p_tier
    when 1 then 'left_small'
    when 2 then 'left_medium'
    when 3 then 'left_large'
    when 4 then 'left_unlimited'
    else null
  end;
$$;

-- The tier a group size alone needs (1..4): the smallest product covering it.
create function public.group_tier(p_max_members integer)
returns integer
language sql immutable set search_path = ''
as $$
  select coalesce(min(t), 4)
    from generate_series(1, 4) as t
   where public.unlock_max_members(public.tier_product(t)) >= p_max_members;
$$;

-- The tier a plan needs. create_event()'s rule: free while the roll is finite
-- and the group is at most free_max_members(); otherwise the group's tier.
create function public.plan_tier(p_max_members integer, p_roll_size integer)
returns integer
language sql immutable set search_path = ''
as $$
  select case
    when p_roll_size is not null and p_max_members <= public.free_max_members() then 0
    else public.group_tier(p_max_members)
  end;
$$;

-- An upgrade product -> how many tiers it is worth. NULL for anything else,
-- which is how the webhook knows a product is not an upgrade.
create function public.upgrade_tier_steps(p_product_id text)
returns integer
language sql immutable set search_path = ''
as $$
  select case p_product_id
    when 'left_upgrade_5' then 1
    when 'left_upgrade_10' then 2
    when 'left_upgrade_15' then 3
    else null
  end;
$$;

-- What to buy to get from one tier to another. NULL when nothing is needed.
create function public.upgrade_product(p_from_tier integer, p_to_tier integer)
returns text
language sql immutable set search_path = ''
as $$
  select case
    when p_to_tier <= p_from_tier then null
    when p_from_tier <= 0 then public.tier_product(p_to_tier)
    else 'left_upgrade_' || (5 * (p_to_tier - p_from_tier))::text
  end;
$$;

-- What the ledger says an event paid for: its unlock, plus its upgrades.
-- Internal.
create function public.event_paid_tier(p_event_id uuid)
returns integer
language sql stable security definer set search_path = ''
as $$
  select least(4,
    coalesce((
      select public.group_tier(p.max_members)
        from public.purchases p
       where p.consumed_by_event_id = p_event_id and p.upgrade_steps is null
       limit 1
    ), 0)
    + coalesce((
      select sum(p.upgrade_steps)::integer
        from public.purchases p
       where p.consumed_by_event_id = p_event_id and p.upgrade_steps is not null
    ), 0)
  );
$$;

-- The tier an event may use without paying again: what it paid for, and never
-- less than the plan it already has (which a door let it have). Internal.
create function public.event_unlocked_tier(p_event_id uuid)
returns integer
language sql stable security definer set search_path = ''
as $$
  select greatest(
           public.plan_tier(e.max_members, e.roll_size),
           public.event_paid_tier(e.id)
         )
    from public.events e
   where e.id = p_event_id;
$$;

-- ---------------------------------------------------------------------------
-- The look
-- ---------------------------------------------------------------------------

-- Before the start only: from the first photo on, the look is in the pictures.
--   hint 'started'
create function public.set_event_look(p_event_id uuid, p_look public.film_look)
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
    raise exception 'the event has started' using errcode = 'P0001', hint = 'started';
  end if;

  if p_look is null then
    raise exception 'a look is required' using errcode = '22023';
  end if;

  update public.events set look = p_look where id = p_event_id
  returning * into v_event;

  return v_event;
end;
$$;

-- ---------------------------------------------------------------------------
-- Group and roll
-- ---------------------------------------------------------------------------

-- p_roll_size: 5, 10, 16, 24, 36, or NULL for the unlimited roll.
--
-- In setup anything valid goes. Once live, only upwards: guests were promised
-- their roll and their place. Never below the people already in the group.
--
-- The plan must be covered by what the event has unlocked. p_transaction_id
-- names a purchase of the caller's to spend on this event first — as in
-- create_event() it is never proof of payment: only a row the ledger holds
-- (written by the service role after RevenueCat confirmed it) counts. A
-- purchase is attached only if the plan is then covered; a refusal rolls the
-- whole call back and burns nothing. Calling again with the same transaction
-- is the same answer.
--
--   hint 'event_closed'      the event is over
--   hint 'demo'              a demo's plan is fixed
--   hint 'below_members'     smaller than the group already is
--   hint 'shrink'            live, and the roll or the group would get smaller
--   hint 'payment_required'  not covered; DETAIL is the product id of the tier
--                            the plan needs (what to buy: event_plan_quote())
--   hint 'unsettled'         p_transaction_id is not in the caller's ledger (yet)
--   hint 'purchase_spent'    that purchase paid for something else
--   hint 'wrong_product'     an upgrade for a free event, or a second unlock
create function public.set_event_plan(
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

  -- The lock serialises plan changes with joins (join_event() takes it too).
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

  -- The same shapes create_event() accepts.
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

  v_needed   := public.plan_tier(p_max_members, p_roll_size);
  v_unlocked := public.event_unlocked_tier(p_event_id);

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
        -- An unlock: only for an event that has none (a free one).
        if exists (
          select 1 from public.purchases p
           where p.consumed_by_event_id = p_event_id and p.upgrade_steps is null
        ) then
          raise exception 'this event already has its unlock; it needs an upgrade'
            using errcode = 'P0001', hint = 'wrong_product';
        end if;
      else
        -- An upgrade lifts a paid tier. On a free event it would be a discount.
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

      v_unlocked := public.event_unlocked_tier(p_event_id);
    end if;
  end if;

  if v_needed > v_unlocked then
    -- Raising here also undoes the attach above: nothing is spent on a plan
    -- the purchase does not reach.
    raise exception 'this plan needs %', public.tier_product(v_needed)
      using errcode = 'P0001',
            hint = 'payment_required',
            detail = public.tier_product(v_needed);
  end if;

  update public.events
     set max_members = p_max_members, roll_size = p_roll_size
   where id = p_event_id
  returning * into v_event;

  return v_event;
end;
$$;

-- What a plan would cost this event, for the settings sheet. Host only; an
-- outsider gets no row. Changes nothing, checks only the price — whether the
-- plan is otherwise allowed is set_event_plan()'s answer.
--   unlocked_product  the tier the event may use today (null = free)
--   required_product  the tier the plan needs (null = free)
--   purchase_product  what to buy to get there (null = nothing)
create function public.event_plan_quote(
  p_event_id    uuid,
  p_max_members integer,
  p_roll_size   integer
)
returns table (unlocked_product text, required_product text, purchase_product text)
language sql stable security definer set search_path = ''
as $$
  select public.tier_product(q.unlocked),
         public.tier_product(q.needed),
         public.upgrade_product(q.unlocked, q.needed)
    from (
      select public.event_unlocked_tier(e.id) as unlocked,
             public.plan_tier(p_max_members, p_roll_size) as needed
        from public.events e
       where e.id = p_event_id
         and e.host_id = auth.uid()
    ) q;
$$;

-- ---------------------------------------------------------------------------
-- Who may call what
-- ---------------------------------------------------------------------------

revoke all on function
  public.tier_product(integer),
  public.group_tier(integer),
  public.plan_tier(integer, integer),
  public.upgrade_tier_steps(text),
  public.upgrade_product(integer, integer),
  public.event_paid_tier(uuid),
  public.event_unlocked_tier(uuid),
  public.set_event_look(uuid, public.film_look),
  public.set_event_plan(uuid, integer, integer, text),
  public.event_plan_quote(uuid, integer, integer)
from public, anon, authenticated;

grant execute on function public.set_event_look(uuid, public.film_look) to authenticated;
grant execute on function public.set_event_plan(uuid, integer, integer, text) to authenticated;
grant execute on function public.event_plan_quote(uuid, integer, integer) to authenticated;

-- The edge functions ask what a product is worth before writing the ledger.
grant execute on function public.upgrade_tier_steps(text) to service_role;
grant execute on function public.tier_product(integer) to service_role;
