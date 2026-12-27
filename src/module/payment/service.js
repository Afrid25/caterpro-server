import mongoose from 'mongoose'
import { AppError } from '../../utils/AppError.js'
import { Booking } from '../booking/model.js'
import { Payment } from './model.js'

export function paymentNotFound() {
  return new AppError(404, 'NOT_FOUND', 'This payment does not exist.')
}

/** Ends an attempt that Stripe closed or refused. The customer can start a new one. */
export async function failPayment(payment, failureReason) {
  await mongoose.connection.transaction(async (session) => {
    const { matchedCount } = await Payment.updateOne(
      { _id: payment._id, status: 'pending' },
      { $set: { status: 'failed', failureReason, failedAt: new Date() } },
      { session },
    )
    // Another request finished this payment first, so the booking already has its state.
    if (matchedCount === 0) return
    await Booking.updateOne(
      { _id: payment.booking, status: 'completed', paymentStatus: 'pending' },
      { $set: { paymentStatus: 'failed' } },
      { session },
    )
  })
}
