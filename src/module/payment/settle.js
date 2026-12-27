import mongoose from 'mongoose'
import { AppError } from '../../utils/AppError.js'
import { Booking, UNPAID_STATUSES } from '../booking/model.js'
import { announcePayment } from '../notification/bookingMessages.js'
import { MINOR_UNITS, Payment } from './model.js'
import { failPayment } from './service.js'

const DUPLICATE_KEY_CODE = 11000

function mismatch(payment, reason) {
  console.error(`Payment ${payment.transactionId} was not accepted: ${reason}`)
  return new AppError(409, 'PAYMENT_MISMATCH', 'This payment does not match the booking. Please contact CaterPro.')
}

/** Names the first value of Stripe that differs from our own records. Empty when all agree. */
function findDifference(session, payment, booking) {
  const { metadata, currency, amount_total: paidAmount } = session
  if (metadata?.paymentId !== payment._id.toString()) return 'payment'
  if (metadata.userId !== payment.customer.toString()) return 'user'
  if (metadata.bookingId !== payment.booking.toString()) return 'booking'
  if (!booking?.customer.equals(payment.customer)) return 'booking owner'
  if (currency !== payment.currency) return 'currency'
  if (paidAmount !== payment.amount * MINOR_UNITS) return 'amount'
  if (paidAmount !== booking.total * MINOR_UNITS) return 'booking total'
  return ''
}

function readCharge({ payment_intent: intent }) {
  const charge = intent?.latest_charge
  const card = charge?.payment_method_details?.card
  const brand = card?.brand ? card.brand[0].toUpperCase() + card.brand.slice(1) : 'Card'
  return {
    stripePaymentIntentId: intent?.id,
    method: card?.last4 ? `${brand} ending in ${card.last4}` : brand,
    // The moment of the payment, not of this check. They differ when the customer closed the tab.
    paidAt: charge?.created ? new Date(charge.created * 1000) : new Date(),
  }
}

/**
 * Both records change, or none. The filters let only one of many requests at the same moment do it.
 * That one gets `true`.
 */
function markPaid(session, payment) {
  return mongoose.connection.transaction(async (transaction) => {
    const { matchedCount } = await Payment.updateOne(
      { _id: payment._id, status: 'pending' },
      { $set: { ...readCharge(session), status: 'paid' } },
      { session: transaction },
    )
    if (matchedCount === 0) return false

    const booking = await Booking.updateOne(
      { _id: payment.booking, status: 'completed', paymentStatus: { $in: UNPAID_STATUSES } },
      { $set: { paymentStatus: 'paid' } },
      { session: transaction },
    )
    // Throwing undoes the change of the payment.
    if (booking.matchedCount === 0) throw mismatch(payment, 'booking state')
    return true
  })
}

async function settlePayment(session, payment) {
  const booking = await Booking.findById(payment.booking).lean()
  const difference = findDifference(session, payment, booking)
  if (difference) throw mismatch(payment, difference)

  const isNewlyPaid = await markPaid(session, payment).catch((error) => {
    if (error?.code === DUPLICATE_KEY_CODE) throw mismatch(payment, 'booking is already paid')
    throw error
  })
  if (isNewlyPaid) await announcePayment(booking, payment)
}

/** Moves a pending payment to what Stripe says. Gives the payment as it is saved now. */
export async function applySession(session, payment) {
  const isPaid = session.status === 'complete' && session.payment_status === 'paid'
  if (!isPaid && session.status !== 'expired') return payment

  if (isPaid) await settlePayment(session, payment)
  else await failPayment(payment, 'session_expired')
  return Payment.findById(payment._id).lean()
}
