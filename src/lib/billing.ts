import { isSupabaseConfigured, supabase } from './supabase';

export type BillingInterval = 'monthly' | 'annual';

export const STRIPE_PRICE_IDS: Record<BillingInterval, string | undefined> = {
  monthly: import.meta.env.VITE_STRIPE_PRICE_MONTHLY,
  annual: import.meta.env.VITE_STRIPE_PRICE_ANNUAL,
};

/** True when both the public price IDs and the auth backend are present. */
export const isStripeConfigured = Boolean(
  STRIPE_PRICE_IDS.monthly && STRIPE_PRICE_IDS.annual && isSupabaseConfigured,
);

export const CHECKOUT_SETUP_HINT =
  'Stripe checkout is not configured in this build. Set VITE_STRIPE_PRICE_MONTHLY and VITE_STRIPE_PRICE_ANNUAL, then deploy the stripe-checkout Supabase function.';

export type CheckoutResult =
  | { ok: true }
  | { ok: false; code: 'demo' | 'not-configured' | 'error'; message: string };

/**
 * Starts hosted Stripe Checkout through the Supabase function. The function
 * owns the secret key and maps the public price ID to a subscription session.
 */
export async function startStripeCheckout(interval: BillingInterval): Promise<CheckoutResult> {
  const priceId = STRIPE_PRICE_IDS[interval];
  if (!priceId || !supabase || !isSupabaseConfigured) {
    return { ok: false, code: 'not-configured', message: CHECKOUT_SETUP_HINT };
  }

  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) {
      return {
        ok: false,
        code: 'error',
        message: 'Sign in before upgrading so the subscription can be attached to your account.',
      };
    }

    const baseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').replace(/\/$/, '');
    const response = await fetch(`${baseUrl}/functions/v1/stripe-checkout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        priceId,
        interval,
        successUrl: `${window.location.origin}/app?checkout=success`,
        cancelUrl: `${window.location.origin}/app?checkout=cancelled`,
      }),
    });

    const payload = (await response.json().catch(() => ({}))) as {
      url?: string;
      checkoutUrl?: string;
      error?: string;
    };

    if (!response.ok) {
      return {
        ok: false,
        code: 'error',
        message: payload.error ?? 'Checkout could not be started. Please try again.',
      };
    }

    const checkoutUrl = payload.url ?? payload.checkoutUrl;
    if (!checkoutUrl) {
      return {
        ok: false,
        code: 'error',
        message: 'Checkout did not return a redirect URL. Please try again.',
      };
    }

    window.location.assign(checkoutUrl);
    return { ok: true };
  } catch {
    return {
      ok: false,
      code: 'error',
      message: 'Checkout is unreachable right now. Check your connection and try again.',
    };
  }
}
