import mongoose from 'mongoose'
import { PAYMENT_STATUSES } from '../booking/model.js'

const { ObjectId } = mongoose.Schema.Types

export const CURRENCY = 'bdt'
/** Stripe counts in poisha, we count in taka. */
export const MINOR_UNITS = 100

// One record per attempt to pay a booking.
const paymentSchema = new mongoose.Schema({
  transactionId: { type: String, required: true, unique: true },
  booking: { type: ObjectId, ref: 'Booking', required: true },
  customer: { type: ObjectId, ref: 'User', required: true },
  manager: { type: ObjectId, ref: 'User', required: true },
  // Whole taka, copied from the booking.
  amount: { type: Number, required: true, min: 1 },
  currency: { type: String, enum: [CURRENCY], default: CURRENCY },
  status: { type: String, enum: PAYMENT_STATUSES, default: 'pending' },
  // The card, such as "Visa ending in 4242". Known only after paying.
  method: String,
  failureReason: { type: String, enum: ['session_expired', 'stripe_rejected'] },
  stripeSessionId: String,
  stripePaymentIntentId: String,
  paidAt: Date,
  failedAt: Date,
  refundedAt: Date,
}, { timestamps: true })

// The keys are the same, so MongoDB needs two names.
paymentSchema.index(
  { booking: 1 },
  { name: 'one_paid_per_booking', unique: true, partialFilterExpression: { status: 'paid' } },
)
paymentSchema.index(
  { booking: 1 },
  { name: 'one_pending_per_booking', unique: true, partialFilterExpression: { status: 'pending' } },
)
paymentSchema.index({ stripeSessionId: 1 }, { unique: true, sparse: true })
paymentSchema.index({ customer: 1, createdAt: -1 })
paymentSchema.index({ manager: 1, createdAt: -1 })

export const Payment = mongoose.model('Payment', paymentSchema)
