import { byId } from '../../utils/byId.js'
import { Booking } from '../booking/model.js'
import { ManagerProfile } from '../manager/model.js'
import { User } from '../user/model.js'

/** The payment alone, without its booking and people. No Stripe id leaves the server. */
export function toPaymentSummary(payment) {
  return {
    id: payment._id.toString(),
    transactionId: payment.transactionId,
    bookingId: payment.booking.toString(),
    amount: payment.amount,
    currency: payment.currency,
    method: payment.method ?? null,
    status: payment.status,
    failureReason: payment.failureReason ?? null,
    createdAt: payment.createdAt,
    paidAt: payment.paidAt ?? null,
    failedAt: payment.failedAt ?? null,
    refundedAt: payment.refundedAt ?? null,
  }
}

/** Rows for lists, in the same order. Everything they name comes in three calls, not three per payment. */
export async function toPaymentRows(payments) {
  const idsOf = (key) => ({ $in: payments.map((payment) => payment[key]) })
  const [bookings, users, profiles] = await Promise.all([
    Booking.find({ _id: idsOf('booking') }, 'packageSnapshot.name eventDate').lean(),
    User.find({ _id: idsOf('customer') }, 'name email').lean(),
    ManagerProfile.find({ user: idsOf('manager') }, 'user businessName').lean(),
  ])
  const [bookingOf, userOf, profileOf] = [byId(bookings), byId(users), byId(profiles, 'user')]

  return payments.map((payment) => {
    const booking = bookingOf.get(payment.booking.toString())
    const customer = userOf.get(payment.customer.toString())
    const profile = profileOf.get(payment.manager.toString())
    return {
      ...toPaymentSummary(payment),
      packageName: booking?.packageSnapshot.name ?? '',
      eventDate: booking?.eventDate ?? null,
      customer: customer ? { id: customer._id.toString(), name: customer.name, email: customer.email } : null,
      manager: profile ? { id: profile.user.toString(), businessName: profile.businessName } : null,
    }
  })
}

export async function toPayment(payment) {
  const [row] = await toPaymentRows([payment])
  return row
}
