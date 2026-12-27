import mongoose from 'mongoose'

// TODO S06.1: use the Booking model here. It must keep this collection name and the field `package`.
/** Gives a Map from package id to the number of its bookings, in any state. */
export async function countBookingsByPackage(packageIds) {
  const rows = await mongoose.connection.collection('bookings').aggregate([
    { $match: { package: { $in: packageIds } } },
    { $group: { _id: '$package', count: { $sum: 1 } } },
  ]).toArray()
  return new Map(rows.map(({ _id, count }) => [_id.toString(), count]))
}
