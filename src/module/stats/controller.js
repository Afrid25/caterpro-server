import { sendSuccess } from '../../utils/sendSuccess.js'
import { toBookingRows } from '../booking/mapper.js'
import { ACTIVE_STATUSES } from '../booking/model.js'
import { findRecentBookings, readerFilter } from '../booking/queries.js'
import { Package } from '../package/model.js'
import { getAwaitingPayment, getRevenue } from '../payment/queries.js'
import { getMonthlyRevenue, getPopularPackages, getStatusDistribution, sumStatuses } from './pipelines.js'

const RECENT_BOOKING_COUNT = 5

export async function getCustomerStats(req, res) {
  const reader = readerFilter(req.user)
  const [distribution, { totalRevenue: totalPaid }, bookings] = await Promise.all([
    getStatusDistribution(reader),
    getRevenue(reader),
    findRecentBookings(reader, RECENT_BOOKING_COUNT),
  ])

  sendSuccess(res, {
    totalBookings: sumStatuses(distribution),
    pending: sumStatuses(distribution, ['pending']),
    confirmed: sumStatuses(distribution, ACTIVE_STATUSES),
    completed: sumStatuses(distribution, ['completed']),
    totalPaid,
    recentBookings: await toBookingRows(bookings),
  })
}

export async function getManagerStats(req, res) {
  const reader = readerFilter(req.user)
  const [totalPackages, distribution, revenue, awaitingPayment, monthlyRevenue, popularPackages] = await Promise.all([
    Package.countDocuments({ ...reader, isArchived: false }),
    getStatusDistribution(reader),
    getRevenue(reader),
    getAwaitingPayment(reader),
    getMonthlyRevenue(reader),
    getPopularPackages(reader),
  ])

  sendSuccess(res, {
    totalPackages,
    bookingRequests: sumStatuses(distribution, ['pending']),
    confirmed: sumStatuses(distribution, ACTIVE_STATUSES),
    completed: sumStatuses(distribution, ['completed']),
    ...revenue,
    awaitingPayment,
    monthlyRevenue,
    statusDistribution: distribution,
    popularPackages,
  })
}
