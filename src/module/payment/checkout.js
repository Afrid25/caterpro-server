import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import { env } from '../../config/env.js'
import { isRefusedByStripe, stripe, toStripeUnavailable } from '../../config/stripe.js'
import { AppError } from '../../utils/AppError.js'
import { getDhakaDate } from '../../utils/dates.js'
import { Booking, UNPAID_STATUSES } from '../booking/model.js'
import { bookingNotFound } from '../booking/service.js'
import { MINOR_UNITS, Payment } from './model.js'
import { failPayment } from './service.js'
import { applySession } from './settle.js'
import { retrieveSession } from './stripeSession.js'

const DUPLICATE_KEY_CODE = 11000

function notPayable() {
  return new AppError(409, 'NOT_PAYABLE', 'This booking cannot be paid now. Reload the page to see its state.')
}

function createTransactionId() {
  return `CP-${getDhakaDate().replaceAll('-', '')}-${randomBytes(4).toString('hex').toUpperCase()}`
}

async function findPayableBooking(bookingId, customer) {
  const booking = await Booking.findOne({ _id: bookingId, customer }).lean()
  if (!booking) throw bookingNotFound()
  if (booking.status !== 'completed' || !UNPAID_STATUSES.includes(booking.paymentStatus)) throw notPayable()
  return booking
}

/** Saves a new attempt. The booking is updated too, so it cannot be paid by another request in between. */
async function insertPayment(booking) {
  return mongoose.connection.transaction(async (session) => {
    const { matchedCount } = await Booking.updateOne(
      { _id: booking._id, status: 'completed', paymentStatus: { $in: UNPAID_STATUSES } },
      { $set: { paymentStatus: 'pending' } },
      { session },
    )
    if (matchedCount === 0) throw notPayable()

    const [payment] = await Payment.create([{
      transactionId: createTransactionId(),
      booking: booking._id,
      customer: booking.customer,
      manager: booking.manager,
      amount: booking.total,
    }], { session })
    return payment.toObject()
  })
}

async function getPendingPayment(booking) {
  const pending = { booking: booking._id, status: 'pending' }
  const found = await Payment.findOne(pending).lean()
  if (found) return found

  try {
    return await insertPayment(booking)
  } catch (error) {
    if (error?.code !== DUPLICATE_KEY_CODE) throw error
    // The unique index refused it: another tab was faster, so both use that payment.
    const faster = await Payment.findOne(pending).lean()
    if (!faster) throw error
    return faster
  }
}

function toSessionRequest(payment, booking) {
  const bookingId = booking._id.toString()
  return {
    mode: 'payment',
    // A filter on the methods that are switched on in the Stripe Dashboard, so cards must be on there.
    allowed_payment_method_types: ['card'],
    wallet_options: { link: { display: 'never' } },
    // Stripe would offer to pay in the currency of the card. The price stays in taka.
    adaptive_pricing: { enabled: false },
    // One line with the full total, so nothing is rounded.
    line_items: [{
      quantity: 1,
      price_data: {
        currency: payment.currency,
        unit_amount: payment.amount * MINOR_UNITS,
        product_data: { name: booking.packageSnapshot.name },
      },
    }],
    client_reference_id: bookingId,
    metadata: { paymentId: payment._id.toString(), bookingId, userId: payment.customer.toString() },
    payment_intent_data: { description: `CaterPro ${payment.transactionId}` },
    // Stripe fills in {CHECKOUT_SESSION_ID}.
    success_url: `${env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.CLIENT_URL}/payment/cancel?booking=${bookingId}`,
  }
}

/** The key makes Stripe answer with the same session if this runs twice for one payment. */
async function openSession(payment, booking) {
  const session = await stripe.checkout.sessions
    .create(toSessionRequest(payment, booking), { idempotencyKey: `checkout-${payment._id}` })
    .catch(async (error) => {
      if (isRefusedByStripe(error)) await failPayment(payment, 'stripe_rejected')
      throw toStripeUnavailable(error)
    })

  await Payment.updateOne({ _id: payment._id, status: 'pending' }, { $set: { stripeSessionId: session.id } })
  return { url: session.url }
}

/** Gives the address of Stripe's page for this booking. An open session is used again. */
export async function startCheckout(bookingId, customer, { isRetry = false } = {}) {
  const booking = await findPayableBooking(bookingId, customer)
  const payment = await getPendingPayment(booking)
  if (!payment.stripeSessionId) return openSession(payment, booking)

  const session = await retrieveSession(payment.stripeSessionId)
  if (session.status === 'open') return { url: session.url }

  const { status } = await applySession(session, payment)
  if (status === 'paid') return { alreadyPaid: true, bookingId: booking._id.toString() }
  if (status === 'failed' && !isRetry) return startCheckout(bookingId, customer, { isRetry: true })
  throw new AppError(409, 'PAYMENT_PROCESSING', 'Your payment is still being processed. Please check again soon.')
}
