import { AppError } from '../../utils/AppError.js'
import { getDhakaDate } from '../../utils/dates.js'
import { Booking } from './model.js'
import { bookingNotFound } from './service.js'

const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  preparation: 'Preparation',
  in_progress: 'In Progress',
  completed: 'Completed',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

// The one step before each target. The request names the target, so a double click cannot move two steps.
const PREVIOUS = { preparation: 'confirmed', in_progress: 'preparation', completed: 'in_progress' }
export const PROGRESS_TARGETS = Object.keys(PREVIOUS)

/** Nothing matched the update. Finds out why. */
async function explainNoMatch({ id, owner, from }) {
  const booking = await Booking.findOne({ ...owner, _id: id }, 'status').lean()
  if (!booking) return bookingNotFound()
  if (booking.status !== from) {
    return new AppError(409, 'STATE_CHANGED', `This booking has changed. It is now: ${STATUS_LABELS[booking.status]}.`)
  }
  return new AppError(409, 'EVENT_DATE_PASSED', 'The event date has passed, so this request cannot be accepted.')
}

/**
 * The only way to change the state of a booking: one atomic update that holds the owner and the
 * expected state. Of two changes at the same moment, one finds nothing to update.
 * `owner` is `{ customer }` or `{ manager }`.
 */
async function changeStatus({ id, owner, from, to, extra = {}, extraFilter = {} }) {
  const [by] = Object.values(owner)
  const booking = await Booking.findOneAndUpdate(
    { ...extraFilter, ...owner, _id: id, status: from },
    { $set: { ...extra, status: to }, $push: { statusHistory: { status: to, at: new Date(), by } } },
    { returnDocument: 'after' },
  ).lean()

  if (!booking) throw await explainNoMatch({ id, owner, from })
  return booking
}

export function cancelBooking(id, customer) {
  return changeStatus({ id, owner: { customer }, from: 'pending', to: 'cancelled' })
}

export function acceptBooking(id, manager) {
  return changeStatus({
    id,
    owner: { manager },
    from: 'pending',
    to: 'confirmed',
    extraFilter: { eventDate: { $gte: getDhakaDate() } },
  })
}

export function rejectBooking(id, manager, reason) {
  return changeStatus({
    id,
    owner: { manager },
    from: 'pending',
    to: 'rejected',
    extra: { rejectionReason: reason },
  })
}

/** Completing before the event date is allowed: the client asks first. Nothing is marked as paid here. */
export function progressBooking(id, manager, to) {
  return changeStatus({ id, owner: { manager }, from: PREVIOUS[to], to })
}
