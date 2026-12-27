import { getDhakaMonths, getDhakaMonthStart } from '../../utils/dates.js'
import { Booking, BOOKING_STATUSES, CLOSED_STATUSES } from '../booking/model.js'
import { ManagerProfile } from '../manager/model.js'
import { Package } from '../package/model.js'
import { Payment } from '../payment/model.js'

const MONTH_COUNT = 12
const TOP_COUNT = 5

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

/** Paid money of the last 12 months: `[{ month: '2027-01', amount }]`, oldest first. */
export async function getMonthlyRevenue(reader) {
  const months = getDhakaMonths(MONTH_COUNT)
  const rows = await Payment.aggregate([
    { $match: { ...reader, status: 'paid', paidAt: { $gte: getDhakaMonthStart(months[0]) } } },
    { $group: {
      _id: { $dateToString: { format: '%Y-%m', date: '$paidAt', timezone: 'Asia/Dhaka' } },
      amount: { $sum: '$amount' },
    } },
  ])
  // A month without a payment has no row, so it is filled in here.
  const amounts = new Map(rows.map(({ _id, amount }) => [_id, amount]))
  return months.map((month) => ({ month, amount: amounts.get(month) ?? 0 }))
}

/** The most requested packages: `[{ id, name, count }]`. A rejected or cancelled request does not count. */
export function getPopularPackages(reader) {
  return Booking.aggregate([
    { $match: { ...reader, status: { $nin: CLOSED_STATUSES } } },
    { $group: { _id: '$package', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: TOP_COUNT },
    // A booked package is archived, never deleted, so it is always found.
    { $lookup: { from: Package.collection.name, localField: '_id', foreignField: '_id', as: 'item' } },
    { $unwind: '$item' },
    { $project: { _id: 0, id: '$_id', name: '$item.name', count: 1 } },
  ])
}

/** The managers with the most bookings in any state: `[{ id, businessName, count }]`. */
export function getBookingsPerManager() {
  return Booking.aggregate([
    { $group: { _id: '$manager', count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $limit: TOP_COUNT },
    { $lookup: { from: ManagerProfile.collection.name, localField: '_id', foreignField: 'user', as: 'profile' } },
    { $unwind: '$profile' },
    { $project: { _id: 0, id: '$_id', businessName: '$profile.businessName', count: 1 } },
  ])
}
