import { Payment } from './model.js'
import { paymentNotFound } from './service.js'
import { applySession } from './settle.js'
import { retrieveSession } from './stripeSession.js'

/** Compares a pending payment with Stripe. Any other state is final here, so Stripe is not asked. */
async function syncPending(payment, options) {
  if (payment.status !== 'pending' || !payment.stripeSessionId) return payment
  return applySession(await retrieveSession(payment.stripeSessionId, options), payment)
}

/** The customer came back from Stripe. The session id proves nothing: it only says which payment to check. */
export async function verifyPayment(sessionId, customer) {
  const payment = await Payment.findOne({ stripeSessionId: sessionId, customer }).lean()
  if (!payment) throw paymentNotFound()
  return syncPending(payment)
}
