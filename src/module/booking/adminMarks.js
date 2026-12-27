import { AppError } from '../../utils/AppError.js'
import { Booking } from './model.js'
import { bookingNotFound } from './service.js'

const UPDATED = { returnDocument: 'after' }

/** One open issue at a time. The filter holds that rule, so two tabs cannot open two. */
export async function openIssue(id, customer, message) {
  const own = { _id: id, customer }
  const booking = await Booking.findOneAndUpdate(
    { ...own, issues: { $not: { $elemMatch: { status: 'open' } } } },
    { $push: { issues: { message, createdAt: new Date() } } },
    UPDATED,
  ).lean()
  if (booking) return booking

  if (!await Booking.exists(own)) throw bookingNotFound()
  throw new AppError(409, 'ISSUE_ALREADY_OPEN', 'You already reported an issue. An admin will answer it first.')
}

export async function resolveIssue(id, issueId, note) {
  const booking = await Booking.findOneAndUpdate(
    { _id: id, issues: { $elemMatch: { _id: issueId, status: 'open' } } },
    { $set: { 'issues.$.status': 'resolved', 'issues.$.note': note, 'issues.$.resolvedAt': new Date() } },
    UPDATED,
  ).lean()
  if (booking) return booking

  if (!await Booking.exists({ _id: id, 'issues._id': issueId })) {
    throw new AppError(404, 'NOT_FOUND', 'This issue does not exist.')
  }
  throw new AppError(409, 'STATE_CHANGED', 'This issue is already resolved.')
}

export async function setFraudFlag(id, { isFraudulent, note }) {
  const booking = await Booking.findByIdAndUpdate(id, { $set: { isFraudulent, fraudNote: note } }, UPDATED).lean()
  if (!booking) throw bookingNotFound()
  return booking
}
