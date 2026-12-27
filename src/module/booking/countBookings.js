import { Booking } from './model.js'

/** Counts bookings in any state. `field` is `package`, `manager` or `customer`. Gives a Map from id to number. */
export async function countBookingsBy(field, ids) {
  const rows = await Booking.aggregate([
    { $match: { [field]: { $in: ids } } },
    { $group: { _id: `$${field}`, count: { $sum: 1 } } },
  ])
  return new Map(rows.map(({ _id, count }) => [_id.toString(), count]))
}
