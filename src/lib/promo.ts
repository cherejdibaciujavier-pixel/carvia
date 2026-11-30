import { isSupabaseConfigured, supabase } from './supabase';

export type RedeemResult = { ok: true; message: string } | { ok: false; message: string };

interface RedeemPayload {
  ok?: boolean;
  message?: string;
}

/**
 * Lifetime access codes are verified by the database, never in the bundle:
 * the code is sent to the redeem_promo_code RPC, which checks it against a
 * hashed row and upgrades the caller's profile server-side.
 */
export async function redeemPromoCode(rawCode: string): Promise<RedeemResult> {
  const code = rawCode.trim();
  if (!code) return { ok: false, message: 'Enter your access code.' };
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, message: 'Access codes need a signed-in cloud account.' };
  }

  const { data, error } = await supabase.rpc('redeem_promo_code', { p_code: code });
  if (error) {
    const missing = /function .*redeem_promo_code|does not exist|Could not find/i.test(
      error.message,
    );
    return {
      ok: false,
      message: missing
        ? 'Access codes are not enabled on this database yet. Apply supabase/SETUP_ALL.sql and try again.'
        : 'The code could not be checked. Try again in a moment.',
    };
  }

  const payload = (data ?? {}) as RedeemPayload;
  if (payload.ok) {
    return { ok: true, message: payload.message ?? 'Lifetime Pro active' };
  }
  return { ok: false, message: payload.message ?? 'That code is not recognised.' };
}
