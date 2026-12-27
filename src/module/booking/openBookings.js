import { Booking, OPEN_STATUSES, UNPAID_STATUSES } from './model.js'

/** True while this customer still has something to cancel, wait for or pay. */
export async function hasOpenBookings(customerId) {
  const found = await Booking.exists({
    customer: customerId,
    $or: [
      { status: { $in: OPEN_STATUSES } },
      { status: 'completed', paymentStatus: { $in: UNPAID_STATUSES } },
    ],
  })
  return Boolean(found)
}
