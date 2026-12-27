import { getDhakaDate } from '../../utils/dates.js'
import { escapeRegex } from '../../utils/escapeRegex.js'
import { buildMeta, getSkip } from '../../utils/pagination.js'
import { Booking, UNPAID_STATUSES } from '../booking/model.js'
import { User } from '../user/model.js'
import { Payment } from './model.js'

async function searchFilter(search) {
  if (!search) return {}
  const text = { $regex: escapeRegex(search), $options: 'i' }
  const customers = await User.distinct('_id', { $or: [{ name: text }, { email: text }] })
  return { $or: [{ transactionId: text }, { customer: { $in: customers } }] }
}

/** One page of payments, newest first. `reader` limits the list to what this user may see. */
export async function findPayments(reader, { status, managerId, search, page, limit }) {
  const filter = {
    ...await searchFilter(search),
    ...(managerId && { manager: managerId }),
    ...(status && { status }),
    ...reader,
  }
  const [payments, total] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1, _id: -1 }).skip(getSkip({ page, limit })).limit(limit).lean(),
    Payment.countDocuments(filter),
  ])
  return { payments, meta: buildMeta({ page, limit }, total) }
}

function getMonthStart() {
  return new Date(`${getDhakaDate().slice(0, 7)}-01T00:00:00+06:00`)
}

/** Money that arrived. Only paid payments count, so a refunded one leaves the sum. */
export async function getRevenue(reader) {
  const inThisMonth = { $gte: ['$paidAt', getMonthStart()] }
  const [row] = await Payment.aggregate([
    { $match: { ...reader, status: 'paid' } },
    { $group: {
      _id: null,
      totalRevenue: { $sum: '$amount' },
      receivedThisMonth: { $sum: { $cond: [inThisMonth, '$amount', 0] } },
      successfulTransactions: { $sum: 1 },
    } },
    { $project: { _id: 0 } },
  ])
  return row ?? { totalRevenue: 0, receivedThisMonth: 0, successfulTransactions: 0 }
}

/** Completed bookings that are not paid. This state is worked out here and never stored. */
export async function getAwaitingPayment(reader) {
  const [row] = await Booking.aggregate([
    { $match: { ...reader, status: 'completed', paymentStatus: { $in: UNPAID_STATUSES } } },
    { $group: { _id: null, count: { $sum: 1 }, amount: { $sum: '$total' } } },
    { $project: { _id: 0 } },
  ])
  return row ?? { count: 0, amount: 0 }
}
