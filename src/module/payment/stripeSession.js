import { stripe, toStripeUnavailable } from '../../config/stripe.js'

/** For checks while a page loads: one short try. */
export const QUICK_CHECK = { timeout: 5000, maxNetworkRetries: 0 }

/** The session with its payment and card, straight from Stripe. */
export function retrieveSession(id, options) {
  return stripe.checkout.sessions
    .retrieve(id, { expand: ['payment_intent.latest_charge'] }, options)
    .catch((error) => { throw toStripeUnavailable(error) })
}
