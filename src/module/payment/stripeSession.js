import { stripe, toStripeUnavailable } from '../../config/stripe.js'

/** The session with its payment and card, straight from Stripe. */
export function retrieveSession(id, options) {
  return stripe.checkout.sessions
    .retrieve(id, { expand: ['payment_intent.latest_charge'] }, options)
    .catch((error) => { throw toStripeUnavailable(error) })
}
