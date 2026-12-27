import { Booking, BOOKING_STATUSES } from '../booking/model.js'

/**
 * How many bookings are in each state: `[{ status, count }]`, in the order of the booking steps.
 * `reader` limits every pipeline here to one user. An admin reads all.
 */
export async function getStatusDistribution(reader) {
  const rows = await Booking.aggregate([
    { $match: reader },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ])
  const counts = new Map(rows.map(({ _id, count }) => [_id, count]))
  return BOOKING_STATUSES.map((status) => ({ status, count: counts.get(status) ?? 0 }))
}

/** Adds up the states in `statuses`. Without them, all bookings. */
export function sumStatuses(distribution, statuses = BOOKING_STATUSES) {
  return distribution
    .filter(({ status }) => statuses.includes(status))
    .reduce((sum, { count }) => sum + count, 0)
}
