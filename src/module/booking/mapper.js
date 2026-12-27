import { byId } from '../../utils/byId.js'
import { ManagerProfile } from '../manager/model.js'
import { User } from '../user/model.js'
import { UNPAID_STATUSES } from './model.js'

function toPackage({ package: id, packageSnapshot }) {
  const { name, image, categoryName } = packageSnapshot
  return { id: id.toString(), name, image: image ?? null, categoryName: categoryName ?? '' }
}

function toCustomer(user) {
  return user && {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    image: user.image ?? null,
  }
}

function toManager(profile) {
  return profile && {
    id: profile.user.toString(),
    businessName: profile.businessName,
    contactNumber: profile.contactNumber,
  }
}

function toRow(booking, { customer, manager }) {
  const { status, paymentStatus } = booking
  return {
    id: booking._id.toString(),
    status,
    paymentStatus,
    isAwaitingPayment: status === 'completed' && UNPAID_STATUSES.includes(paymentStatus),
    eventType: booking.eventType,
    eventDate: booking.eventDate,
    location: booking.location,
    guests: booking.guests,
    specialRequirements: booking.specialRequirements,
    pricePerPerson: booking.pricePerPerson,
    total: booking.total,
    package: toPackage(booking),
    customer,
    manager,
    rejectionReason: booking.rejectionReason ?? null,
    createdAt: booking.createdAt,
  }
}

function toMenuItem({ _id, name, description, foodCategory, image }) {
  return { id: _id.toString(), name, description, foodCategory, image: image ?? null }
}

// Only the customer and the manager of a booking can change its state.
function toHistoryEntry({ status, at, by }, booking) {
  return { status, at, by: by.equals(booking.customer) ? 'customer' : 'manager' }
}

/** Rows for lists, in the same order. The people come in two calls, not two per booking. */
export async function toBookingRows(bookings) {
  const [users, profiles] = await Promise.all([
    User.find({ _id: { $in: bookings.map(({ customer }) => customer) } }).lean(),
    ManagerProfile.find({ user: { $in: bookings.map(({ manager }) => manager) } }).lean(),
  ])
  const customers = byId(users)
  const managers = byId(profiles, 'user')

  return bookings.map((booking) => toRow(booking, {
    customer: toCustomer(customers.get(booking.customer.toString())) ?? null,
    manager: toManager(managers.get(booking.manager.toString())) ?? null,
  }))
}

/** One booking with its menu and history. */
export async function toBooking(booking) {
  const [row] = await toBookingRows([booking])
  return {
    ...row,
    package: { ...row.package, menuItems: booking.packageSnapshot.menuItems.map(toMenuItem) },
    statusHistory: booking.statusHistory.map((entry) => toHistoryEntry(entry, booking)),
  }
}
