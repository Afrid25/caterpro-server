import mongoose from 'mongoose'
import { escapeRegex } from '../../utils/escapeRegex.js'
import { buildMeta, getSkip } from '../../utils/pagination.js'
import { User } from '../user/model.js'
import { ACCEPTED_STATUSES, Booking, UNPAID_STATUSES } from './model.js'

const NEWEST_FIRST = { createdAt: -1, _id: -1 }
const HAS_OPEN_ISSUE = { $elemMatch: { status: 'open' } }

/** `_id` breaks ties, so no row repeats or vanishes between pages. Event dates are text that sorts by day. */
export const SORTS = {
  newest: NEWEST_FIRST,
  date_asc: { eventDate: 1, _id: 1 },
  date_desc: { eventDate: -1, _id: -1 },
}

/** The bookings that this user may read. An admin reads all. */
export function readerFilter({ role, _id }) {
  if (role === 'admin') return {}
  return role === 'manager' ? { manager: _id } : { customer: _id }
}

/** The chosen filters of a list, as one MongoDB filter. `awaiting` is never stored. */
export function buildFilter({ status, paymentStatus, eventDate, managerId, hasOpenIssue, isFraudulent }) {
  const isAwaiting = paymentStatus === 'awaiting'
  return {
    ...(status && { status: { $in: status } }),
    ...(paymentStatus && { paymentStatus: isAwaiting ? { $in: UNPAID_STATUSES } : paymentStatus }),
    // Before completion nothing is due, so only completed bookings can await a payment.
    ...(isAwaiting && { $and: [{ status: 'completed' }] }),
    ...(eventDate && { eventDate }),
    // An aggregation does not turn text into an id.
    ...(managerId && { manager: new mongoose.Types.ObjectId(managerId) }),
    ...(hasOpenIssue !== undefined && { issues: hasOpenIssue ? HAS_OPEN_ISSUE : { $not: HAS_OPEN_ISSUE } }),
    ...(isFraudulent !== undefined && { isFraudulent: isFraudulent ? true : { $ne: true } }),
  }
}

// Runs after the booking filters, so only the remaining bookings look up their customer.
function customerSearch(search, fields) {
  if (!search) return []
  const text = { $regex: escapeRegex(search), $options: 'i' }
  return [
    { $lookup: { from: User.collection.name, localField: 'customer', foreignField: '_id', as: 'person' } },
    { $match: { $or: fields.map((field) => ({ [`person.${field}`]: text })) } },
  ]
}

/** One page of bookings, and the total after the filters. `searchFields` are fields of the customer. */
export async function findBookings(filter, { search, searchFields, sort = NEWEST_FIRST, page, limit }) {
  const [{ rows, count }] = await Booking.aggregate([
    { $match: filter },
    ...customerSearch(search, searchFields),
    { $sort: sort },
    { $facet: {
      rows: [{ $skip: getSkip({ page, limit }) }, { $limit: limit }],
      count: [{ $count: 'total' }],
    } },
  ])
  return { bookings: rows, meta: buildMeta({ page, limit }, count[0]?.total ?? 0) }
}

/** The events of one manager in a YYYY-MM month. Dates are text, so `-31` ends every month. */
export function findMonthEvents(manager, month) {
  return Booking.find({
    manager,
    status: { $in: ACCEPTED_STATUSES },
    eventDate: { $gte: `${month}-01`, $lte: `${month}-31` },
  }).sort(SORTS.date_asc).lean()
}

export function findRecentBookings(filter, count) {
  return Booking.find(filter).sort(NEWEST_FIRST).limit(count).lean()
}
