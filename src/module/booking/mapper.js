import { byId } from '../../utils/byId.js'
import { ManagerProfile } from '../manager/model.js'
import { toPaymentSummary } from '../payment/mapper.js'
import { Payment } from '../payment/model.js'
import { toReview } from '../review/mapper.js'
import { Review } from '../review/model.js'
import { User } from '../user/model.js'
import { ACTIVE_STATUSES, Booking, UNPAID_STATUSES } from './model.js'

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

function toIssue({ _id, message, status, note, createdAt, resolvedAt }) {
  return { id: _id.toString(), message, status, note, createdAt, resolvedAt: resolvedAt ?? null }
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

/** Rows for the admin list. These fields never reach a customer or a manager. */
export async function toAdminRows(bookings) {
  const rows = await toBookingRows(bookings)
  return rows.map((row, index) => ({
    ...row,
    isFraudulent: bookings[index].isFraudulent,
    openIssueCount: bookings[index].issues.filter(({ status }) => status === 'open').length,
  }))
}

/** One booking with its menu, history, issues, newest payment and review. */
async function toBooking(booking) {
  const [[row], payment, review] = await Promise.all([
    toBookingRows([booking]),
    Payment.findOne({ booking: booking._id }).sort({ createdAt: -1, _id: -1 }).lean(),
    Review.findOne({ booking: booking._id }).lean(),
  ])
  return {
    ...row,
    package: { ...row.package, menuItems: booking.packageSnapshot.menuItems.map(toMenuItem) },
    statusHistory: booking.statusHistory.map((entry) => toHistoryEntry(entry, booking)),
    issues: booking.issues.map(toIssue),
    payment: payment && toPaymentSummary(payment),
    review: review && toReview(review),
  }
}

function toCustomerExtras({ status, paymentStatus }, { review }) {
  const isCompleted = status === 'completed'
  return {
    canCancel: status === 'pending',
    canPay: isCompleted && UNPAID_STATUSES.includes(paymentStatus),
    canReview: isCompleted && paymentStatus === 'paid' && !review,
  }
}

async function toManagerExtras({ status, manager, eventDate }) {
  if (status !== 'pending') return {}
  // Only a hint for the manager. Two events on one day are allowed.
  const sameDay = await Booking.find({ manager, eventDate, status: { $in: ACTIVE_STATUSES } }).lean()
  return { sameDateEvents: await toBookingRows(sameDay) }
}

function toAdminExtras({ isFraudulent, fraudNote }) {
  return { isFraudulent, fraudNote }
}

const EXTRAS = { customer: toCustomerExtras, manager: toManagerExtras, admin: toAdminExtras }

/** The whole booking for one reader. Buttons follow these flags, so every screen agrees. */
export async function toBookingFor(role, booking) {
  const view = await toBooking(booking)
  return { ...view, ...await EXTRAS[role](booking, view) }
}
