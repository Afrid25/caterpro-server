import { sendSuccess } from '../../utils/sendSuccess.js'
import { toBookingRows } from '../booking/mapper.js'
import { ACTIVE_STATUSES } from '../booking/model.js'
import { findRecentBookings, readerFilter } from '../booking/queries.js'
import { Package } from '../package/model.js'
import { getAwaitingPayment, getRevenue } from '../payment/queries.js'
import { User } from '../user/model.js'
import {
  getBookingsPerManager,
  getMonthlyRevenue,
  getPopularPackages,
  getStatusDistribution,
  sumStatuses,
} from './pipelines.js'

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
    statusDistribution: distribution,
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

/** The four charts of the admin overview, side by side. */
async function getPlatformCharts() {
  const [monthlyRevenue, statusDistribution, popularPackages, bookingsPerManager] = await Promise.all([
    getMonthlyRevenue({}),
    getStatusDistribution({}),
    getPopularPackages({}),
    getBookingsPerManager(),
  ])
  return { monthlyRevenue, statusDistribution, popularPackages, bookingsPerManager }
}

export async function getAdminStats(req, res) {
  const [customers, managers, packages, { totalRevenue: revenue }, awaitingPayment, charts] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'manager' }),
    Package.countDocuments({ isArchived: false }),
    getRevenue({}),
    getAwaitingPayment({}),
    getPlatformCharts(),
  ])

  sendSuccess(res, {
    customers,
    managers,
    packages,
    bookings: sumStatuses(charts.statusDistribution),
    completedEvents: sumStatuses(charts.statusDistribution, ['completed']),
    revenue,
    awaitingPayment,
    ...charts,
  })
}
