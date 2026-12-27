import { AppError } from '../../utils/AppError.js'
import { escapeRegex } from '../../utils/escapeRegex.js'
import { buildMeta, getSkip } from '../../utils/pagination.js'
import { sendSuccess } from '../../utils/sendSuccess.js'
import { toUser } from '../user/controller.js'
import { User } from '../user/model.js'
import { toProfile } from './controller.js'
import { makeManager } from './makeManager.js'
import { ManagerProfile } from './model.js'

function buildUserFilter({ isActive, search }) {
  const text = { $regex: escapeRegex(search), $options: 'i' }
  return {
    ...(isActive !== undefined && { 'user.isActive': isActive }),
    ...(search && { $or: [{ businessName: text }, { 'user.name': text }, { 'user.email': text }] }),
  }
}

// TODO S05.1 and S06.1: count packages and bookings with a $lookup in this pipeline.
function toListRow({ user, ...profile }) {
  return { ...toProfile({ ...profile, user: user._id }), user: toUser(user), packageCount: 0, bookingCount: 0 }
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

  sendSuccess(res, result.rows.map(toListRow), {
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

  // TODO S05.1 and S06.1: real packages and bookings.
  sendSuccess(res, { ...toProfile(profile), user: toUser(user), openBookingCount: 0, packages: [], recentBookings: [] })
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
  sendSuccess(res, toProfile(await makeManager(user, {}, { onlyPending: true })))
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
