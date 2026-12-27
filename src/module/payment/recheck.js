import { AppError } from '../../utils/AppError.js'
import { Booking, UNPAID_STATUSES } from '../booking/model.js'
import { Payment } from './model.js'
import { paymentNotFound } from './service.js'
import { applySession } from './settle.js'
import { QUICK_CHECK, retrieveSession } from './stripeSession.js'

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

/**
 * For reading only. Covers a customer who paid and closed the tab. If Stripe does not answer in time,
 * the reader gets the saved payment.
 */
export async function refreshPending(payment) {
  try {
    return await syncPending(payment, QUICK_CHECK)
  } catch (error) {
    // Known failures are already logged where they start.
    if (!(error instanceof AppError)) console.error('Payment recheck failed', error)
    return payment
  }
}

/** Gives the booking after its pending payment was compared with Stripe. */
export async function refreshBookingPayment(booking) {
  if (booking.status !== 'completed' || !UNPAID_STATUSES.includes(booking.paymentStatus)) return booking

  const payment = await Payment.findOne({ booking: booking._id, status: 'pending' }).lean()
  if (!payment) return booking
  const { status } = await refreshPending(payment)
  return status === 'pending' ? booking : Booking.findById(booking._id).lean()
}
