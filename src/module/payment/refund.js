import mongoose from 'mongoose'
import { stripe, toStripeUnavailable } from '../../config/stripe.js'
import { AppError } from '../../utils/AppError.js'
import { Booking } from '../booking/model.js'
import { Payment } from './model.js'
import { QUICK_CHECK } from './stripeSession.js'

function markRefunded(payment) {
  return mongoose.connection.transaction(async (session) => {
    const { matchedCount } = await Payment.updateOne(
      { _id: payment._id, status: 'paid' },
      { $set: { status: 'refunded', refundedAt: new Date() } },
      { session },
    )
    if (matchedCount === 0) return
    await Booking.updateOne(
      { _id: payment.booking, paymentStatus: 'paid' },
      { $set: { paymentStatus: 'refunded' } },
      { session },
    )
  })
}

/** Refunds are made in the Stripe Dashboard. We only read them, and only a full refund counts. */
export async function refreshRefund(payment) {
  if (payment.status !== 'paid' || !payment.stripePaymentIntentId) return payment
  try {
    const intent = await stripe.paymentIntents
      .retrieve(payment.stripePaymentIntentId, { expand: ['latest_charge'] }, QUICK_CHECK)
      .catch((error) => { throw toStripeUnavailable(error) })
    if (!intent.latest_charge?.refunded) return payment

    await markRefunded(payment)
    return await Payment.findById(payment._id).lean()
  } catch (error) {
    // Reading never fails because of Stripe: the admin gets the saved payment.
    if (!(error instanceof AppError)) console.error('Refund check failed', error)
    return payment
  }
}
