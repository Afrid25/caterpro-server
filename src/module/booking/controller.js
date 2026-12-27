import { AppError } from '../../utils/AppError.js'
import { sendSuccess } from '../../utils/sendSuccess.js'
import {
  announceAcceptance,
  announceCancellation,
  announceIssue,
  announceIssueAnswer,
  announceProgress,
  announceRejection,
  announceRequest,
} from '../notification/bookingMessages.js'
import { refreshBookingPayment } from '../payment/recheck.js'
import { openIssue, resolveIssue, setFraudFlag } from './adminMarks.js'
import { acceptBooking, cancelBooking, progressBooking, rejectBooking } from './changeStatus.js'
import { toAdminRows, toBookingFor, toBookingRows } from './mapper.js'
import { ACCEPTED_STATUSES, Booking } from './model.js'
import { createBookingPdf, getBookingNumber } from './pdf.js'
import { buildFilter, findBookings, findMonthEvents, readerFilter, SORTS } from './queries.js'
import { bookingNotFound, createBooking } from './service.js'

export async function requestBooking(req, res) {
  const { booking, isNew } = await createBooking(req.user._id, req.valid.body)
  if (isNew) await announceRequest(booking)
  sendSuccess(res, await toBookingFor(req.user.role, booking), { status: isNew ? 201 : 200 })
}

export async function listMyBookings(req, res) {
  const { page, limit, ...filters } = req.valid.query
  const filter = { ...buildFilter(filters), ...readerFilter(req.user) }
  const { bookings, meta } = await findBookings(filter, { page, limit })
  sendSuccess(res, await toBookingRows(bookings), { meta })
}

// Events are bookings too: the event tabs ask for their states, sorted by event date.
export async function listManagedBookings(req, res) {
  const { search, sort, page, limit, ...filters } = req.valid.query
  const filter = { ...buildFilter(filters), ...readerFilter(req.user) }
  const { bookings, meta } = await findBookings(
    filter,
    { search, searchFields: ['name'], sort: SORTS[sort], page, limit },
  )
  sendSuccess(res, await toBookingRows(bookings), { meta })
}

export async function listMonthEvents(req, res) {
  const events = await findMonthEvents(req.user._id, req.valid.query.month)
  sendSuccess(res, await toBookingRows(events))
}

export async function listAllBookings(req, res) {
  const { search, page, limit, ...filters } = req.valid.query
  const { bookings, meta } = await findBookings(
    buildFilter(filters),
    { search, searchFields: ['name', 'email'], page, limit },
  )
  sendSuccess(res, await toAdminRows(bookings), { meta })
}

// The reader is part of the filter, so a booking of someone else looks like a missing one.
async function findForReader(req) {
  const booking = await Booking.findOne({ ...readerFilter(req.user), _id: req.valid.params.id }).lean()
  if (!booking) throw bookingNotFound()
  return booking
}

export async function getBooking(req, res) {
  const booking = await refreshBookingPayment(await findForReader(req))
  sendSuccess(res, await toBookingFor(req.user.role, booking))
}

export async function downloadPdf(req, res) {
  const booking = await findForReader(req)
  if (!ACCEPTED_STATUSES.includes(booking.status)) {
    throw new AppError(409, 'PDF_NOT_READY', 'The document is ready after the caterer accepts the booking.')
  }
  const view = await toBookingFor(req.user.role, booking)
  const file = await createBookingPdf(view)
  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="caterpro-booking-${getBookingNumber(view)}.pdf"`,
    // It has a phone number in it, so no shared cache may keep it.
    'Cache-Control': 'private, no-store',
  })
  res.send(file)
}

export async function cancel(req, res) {
  const booking = await cancelBooking(req.valid.params.id, req.user._id)
  await announceCancellation(booking)
  sendSuccess(res, await toBookingFor(req.user.role, booking))
}

export async function accept(req, res) {
  const booking = await acceptBooking(req.valid.params.id, req.user._id)
  await announceAcceptance(booking)
  sendSuccess(res, await toBookingFor(req.user.role, booking))
}

export async function reject(req, res) {
  const booking = await rejectBooking(req.valid.params.id, req.user._id, req.valid.body.reason)
  await announceRejection(booking)
  sendSuccess(res, await toBookingFor(req.user.role, booking))
}

export async function progress(req, res) {
  const booking = await progressBooking(req.valid.params.id, req.user._id, req.valid.body.to)
  await announceProgress(booking)
  sendSuccess(res, await toBookingFor(req.user.role, booking))
}

export async function reportIssue(req, res) {
  const booking = await openIssue(req.valid.params.id, req.user._id, req.valid.body.message)
  await announceIssue(booking)
  sendSuccess(res, await toBookingFor(req.user.role, booking), { status: 201 })
}

export async function resolve(req, res) {
  const { id, issueId } = req.valid.params
  const booking = await resolveIssue(id, issueId, req.valid.body.note)
  await announceIssueAnswer(booking)
  sendSuccess(res, await toBookingFor(req.user.role, booking))
}

export async function flagFraud(req, res) {
  const booking = await setFraudFlag(req.valid.params.id, req.valid.body)
  sendSuccess(res, await toBookingFor(req.user.role, booking))
}
