/**
 * Change an event's group and roll, reconciling the purchase that pays for it.
 *
 * `create-event`'s sibling for an event that already exists (1.3.0, the host's
 * settings sheet). The reason it exists is the same: the client arrives
 * milliseconds after the store took the money and RevenueCat's webhook has not
 * landed, so the transaction is looked up at RevenueCat directly, written to
 * the ledger under the store's id (`ledgerIdOf`), and only then spent.
 *
 * **Every rule lives in `set_event_plan()`**, which this calls with the host's
 * own JWT: who may change the plan, what a live event may still change, which
 * tier a plan needs, whether the purchase is the right one, and that a purchase
 * is spent once. The RPC attaches the purchase and applies the plan in one
 * transaction — a refusal burns nothing, and the same transaction sent twice is
 * the same answer.
 *
 * A change that costs nothing does not need this function: the client calls
 * the RPC directly. Sent here without a transaction id it is passed through.
 *
 * Request   POST { eventId, maxMembers, rollSize: number | null, transactionId?: string | null }
 * Response  200  { event }                       the updated events row
 *           400  { error, code, hint, details }  the RPC's refusal, untouched:
 *                  hint 'unsettled'         the purchase is not in the ledger yet — retry
 *                  hint 'payment_required'  details = the product id of the tier needed
 *                  hint 'purchase_spent' | 'wrong_product' | 'shrink' |
 *                       'below_members' | 'event_closed' | 'demo'
 */

import { createClient } from 'jsr:@supabase/supabase-js@2';

import { reconcileTransaction } from '../_shared/revenuecat.ts';
import { isUserId } from '../_shared/tiers.ts';

const json = (body: unknown, status: number) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

type UpgradeEventBody = {
  eventId?: string;
  maxMembers?: number;
  /** 5, 10, 16, 24, 36 — or null for the unlimited roll. */
  rollSize?: number | null;
  transactionId?: string | null;
};

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);

  // The caller's own JWT identifies them; set_event_plan() reads auth.uid().
  const authHeader = req.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) return json({ error: 'unauthorized' }, 401);

  let body: UpgradeEventBody;
  try {
    body = await req.json();
  } catch {
    return json({ error: 'invalid body' }, 400);
  }

  const { eventId, maxMembers, rollSize, transactionId } = body;

  // Shape checks only; the rules are the RPC's.
  if (!isUserId(eventId)) return json({ error: 'invalid event' }, 400);
  if (!Number.isInteger(maxMembers)) return json({ error: 'invalid group size' }, 400);
  if (rollSize != null && !Number.isInteger(rollSize)) {
    return json({ error: 'invalid roll size' }, 400);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;

  // Acts as the user: RLS applies, and the RPC sees the right auth.uid().
  const asUser = createClient(supabaseUrl, Deno.env.get('SUPABASE_ANON_KEY')!, {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: auth } = await asUser.auth.getUser();
  const userId = auth.user?.id;
  if (!isUserId(userId)) return json({ error: 'unauthorized' }, 401);

  const claimed = typeof transactionId === 'string' && transactionId ? transactionId : null;

  /*
    The client names RevenueCat's id; the ledger is keyed by the store's, which
    only the reconcile can tell us. RevenueCat confirming the transaction for
    this user is what makes the ledger row — an invented id gets none.
  */
  let ledgerId: string | null = null;

  if (claimed) {
    try {
      ledgerId = await reconcileTransaction(userId, claimed, supabaseUrl);
    } catch (e) {
      // Non-fatal: the webhook may have written the row already (on a store
      // where both ids agree, the client's id then finds it). Otherwise the
      // RPC answers 'unsettled' and the client retries.
      console.error('reconcile failed', e);
    }
  }

  const { data, error } = await asUser.rpc('set_event_plan', {
    p_event_id: eventId,
    p_max_members: maxMembers,
    p_roll_size: rollSize ?? null,
    p_transaction_id: ledgerId ?? claimed,
  });

  if (error) {
    return json(
      { error: error.message, code: error.code, hint: error.hint, details: error.details },
      400
    );
  }

  if (!data) return json({ error: 'the plan was not changed' }, 400);

  return json({ event: data }, 200);
});
