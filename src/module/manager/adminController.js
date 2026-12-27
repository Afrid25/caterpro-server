import { AppError } from '../../utils/AppError.js'
import { escapeRegex } from '../../utils/escapeRegex.js'
import { buildMeta, getSkip } from '../../utils/pagination.js'
import { sendSuccess } from '../../utils/sendSuccess.js'
import { countBookingsBy } from '../booking/countBookings.js'
import { toBookingRows } from '../booking/mapper.js'
import { Booking, OPEN_STATUSES } from '../booking/model.js'
import { findRecentBookings } from '../booking/queries.js'
import { announceApproval, announceRefusal } from '../notification/partnerMessages.js'
import { Package } from '../package/model.js'
import { NEWEST_FIRST } from '../package/queries.js'
import { toManagedPackages } from '../package/view.js'
import { toUser } from '../user/controller.js'
import { User } from '../user/model.js'
import { toProfile } from './controller.js'
import { makeManager } from './makeManager.js'
import { ManagerProfile } from './model.js'

const RECENT_BOOKING_COUNT = 10

function buildUserFilter({ isActive, search }) {
  const text = { $regex: escapeRegex(search), $options: 'i' }
  return {
    ...(isActive !== undefined && { 'user.isActive': isActive }),
    ...(search && { $or: [{ businessName: text }, { 'user.name': text }, { 'user.email': text }] }),
  }
}

async function countPackagesByManager(managerIds) {
  const rows = await Package.aggregate([
    { $match: { manager: { $in: managerIds }, isArchived: false } },
    { $group: { _id: '$manager', count: { $sum: 1 } } },
  ])
  return new Map(rows.map(({ _id, count }) => [_id.toString(), count]))
}

function toListRow({ user, ...profile }, { packageCounts, bookingCounts }) {
  return {
    ...toProfile({ ...profile, user: user._id }),
    user: toUser(user),
    packageCount: packageCounts.get(user._id.toString()) ?? 0,
    bookingCount: bookingCounts.get(user._id.toString()) ?? 0,
  }
}

export async function listManagers(req, res) {
  const { status, page, limit, ...filters } = req.valid.query

  const [result] = await ManagerProfile.aggregate([
    { $match: status ? { status } : {} },
    { $lookup: { from: User.collection.name, localField: 'user', foreignField: '_id', as: 'user' } },
    { $unwind: '$user' },
    { $match: buildUserFilter(filters) },
    { $sort: { createdAt: -1, _id: -1 } },
    { $facet: {
      rows: [{ $skip: getSkip({ page, limit }) }, { $limit: limit }],
      count: [{ $count: 'total' }],
    } },
  ])

  const managerIds = result.rows.map(({ user }) => user._id)
  const [packageCounts, bookingCounts] = await Promise.all([
    countPackagesByManager(managerIds),
    countBookingsBy('manager', managerIds),
  ])
  sendSuccess(res, result.rows.map((row) => toListRow(row, { packageCounts, bookingCounts })), {
    meta: buildMeta({ page, limit }, result.count[0]?.total ?? 0),
  })
}

export async function getManager(req, res) {
  const { userId } = req.valid.params
  const [profile, user] = await Promise.all([
    ManagerProfile.findOne({ user: userId }).lean(),
    User.findById(userId).lean(),
  ])
  if (!profile || !user) throw new AppError(404, 'NOT_FOUND', 'This manager does not exist.')

  const [packages, bookings, openBookingCount] = await Promise.all([
    Package.find({ manager: userId, isArchived: false }).sort(NEWEST_FIRST).lean(),
    findRecentBookings({ manager: userId }, RECENT_BOOKING_COUNT),
    Booking.countDocuments({ manager: userId, status: { $in: OPEN_STATUSES } }),
  ])
  sendSuccess(res, {
    ...toProfile(profile),
    user: toUser(user),
    openBookingCount,
    packages: await toManagedPackages(packages),
    recentBookings: await toBookingRows(bookings),
  })
}

export async function addManager(req, res) {
  const { email, ...profileData } = req.valid.body
  const user = await User.findOne({ email }).lean()
  if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'No registered user has this email.')

  sendSuccess(res, toProfile(await makeManager(user, profileData)), { status: 201 })
}

async function requireApplication(userId) {
  const profile = await ManagerProfile.exists({ user: userId })
  if (!profile) throw new AppError(404, 'NOT_FOUND', 'This application does not exist.')
}

function alreadyDecided() {
  return new AppError(409, 'STATE_CHANGED', 'This application is no longer pending. Reload and try again.')
}

export async function approveManager(req, res) {
  const { userId } = req.valid.params
  await requireApplication(userId)
  if (!await ManagerProfile.exists({ user: userId, status: 'pending' })) throw alreadyDecided()

  const user = await User.findById(userId).lean()
  const profile = await makeManager(user, {}, { onlyPending: true })
  await announceApproval(profile)
  sendSuccess(res, toProfile(profile))
}

export async function rejectManager(req, res) {
  const { userId } = req.valid.params
  const profile = await ManagerProfile.findOneAndUpdate(
    { user: userId, status: 'pending' },
    { $set: { status: 'rejected', rejectionReason: req.valid.body.reason } },
    { returnDocument: 'after' },
  ).lean()

  if (!profile) {
    await requireApplication(userId)
    throw alreadyDecided()
  }
  await announceRefusal(profile)
  sendSuccess(res, toProfile(profile))
}

// Only managers match, so no admin or customer can be switched off here.
export async function setManagerActive(req, res) {
  const { userId } = req.valid.params
  const { isActive } = req.valid.body
  const result = await User.updateOne({ _id: userId, role: 'manager' }, { $set: { isActive } })
  if (result.matchedCount === 0) throw new AppError(404, 'NOT_FOUND', 'This manager does not exist.')

  sendSuccess(res, { userId, isActive })
}
