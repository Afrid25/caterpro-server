import { AppError } from '../../utils/AppError.js'
import { escapeRegex } from '../../utils/escapeRegex.js'
import { buildMeta, getSkip } from '../../utils/pagination.js'
import { sendSuccess } from '../../utils/sendSuccess.js'
import { countBookingsBy } from '../booking/countBookings.js'
import { toBookingRows } from '../booking/mapper.js'
import { Booking } from '../booking/model.js'
import { findRecentBookings } from '../booking/queries.js'
import { makeManager, requireFreeCustomer } from '../manager/makeManager.js'
import { ManagerProfile } from '../manager/model.js'
import { getRevenue } from '../payment/queries.js'
import { toUser } from './controller.js'
import { User } from './model.js'

const RECENT_BOOKING_COUNT = 5

export async function listCustomers(req, res) {
  const { search, page, limit } = req.valid.query
  const text = { $regex: escapeRegex(search), $options: 'i' }
  const filter = { role: 'customer', ...(search && { $or: [{ name: text }, { email: text }] }) }

  const [customers, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1, _id: -1 }).skip(getSkip({ page, limit })).limit(limit).lean(),
    User.countDocuments(filter),
  ])

  const bookingCounts = await countBookingsBy('customer', customers.map(({ _id }) => _id))
  const rows = customers.map((customer) => ({
    ...toUser(customer),
    bookingCount: bookingCounts.get(customer._id.toString()) ?? 0,
  }))
  sendSuccess(res, rows, { meta: buildMeta({ page, limit }, total) })
}

export async function getUser(req, res) {
  const user = await User.findById(req.valid.params.id).lean()
  if (!user) throw new AppError(404, 'NOT_FOUND', 'This user does not exist.')

  const [bookingCount, bookings, { totalRevenue: totalPaid }] = await Promise.all([
    Booking.countDocuments({ customer: user._id }),
    findRecentBookings({ customer: user._id }, RECENT_BOOKING_COUNT),
    getRevenue({ customer: user._id }),
  ])
  sendSuccess(res, { ...toUser(user), bookingCount, totalPaid, recentBookings: await toBookingRows(bookings) })
}

async function promoteToManager(user, { businessName, contactNumber }) {
  const hasProfile = await ManagerProfile.exists({ user: user._id })
  const missing = {
    ...(!businessName && { businessName: 'Enter the business name.' }),
    ...(!contactNumber && { contactNumber: 'Enter a phone number.' }),
  }
  if (!hasProfile && Object.keys(missing).length > 0) {
    throw new AppError(400, 'VALIDATION_ERROR', 'This user has no business profile yet.', missing)
  }

  await makeManager(user, { ...(businessName && { businessName }), ...(contactNumber && { contactNumber }) })
}

async function promoteToAdmin(user) {
  await requireFreeCustomer(user)
  const result = await User.updateOne({ _id: user._id, role: 'customer' }, { $set: { role: 'admin' } })
  if (result.matchedCount === 0) {
    throw new AppError(409, 'STATE_CHANGED', 'This was changed in the meantime. Reload and try again.')
  }
}

// Roles only go up from customer, and nobody can change their own role.
// So no request can take the admin role away, and the last admin always stays.
export async function changeRole(req, res) {
  const { id } = req.valid.params
  const { role, ...business } = req.valid.body
  if (req.user._id.equals(id)) {
    throw new AppError(409, 'OWN_ACCOUNT', 'You cannot change your own role.')
  }

  const user = await User.findById(id).lean()
  if (!user) throw new AppError(404, 'NOT_FOUND', 'This user does not exist.')

  if (role === 'manager') {
    await requireFreeCustomer(user)
    await promoteToManager(user, business)
  } else {
    await promoteToAdmin(user)
  }
  sendSuccess(res, toUser({ ...user, role }))
}
