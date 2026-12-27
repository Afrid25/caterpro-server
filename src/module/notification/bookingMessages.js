import {
  bookingAcceptedEmail,
  bookingRejectedEmail,
  newRequestEmail,
  paymentDueEmail,
  paymentReceivedEmail,
  requestSentEmail,
} from '../../utils/emailTemplates.js'
import { formatEventDate } from '../../utils/dates.js'
import { formatTaka } from '../../utils/formatTaka.js'
import { sendEmail } from '../../utils/sendEmail.js'
import { ManagerProfile } from '../manager/model.js'
import { User } from '../user/model.js'
import { announce, notify, notifyAdmins } from './notify.js'

/** Who the messages are about. Read once for each change. */
async function findPeople({ customer, manager }) {
  const [customerUser, managerUser, profile] = await Promise.all([
    User.findById(customer, 'name email').lean(),
    User.findById(manager, 'email').lean(),
    ManagerProfile.findOne({ user: manager }, 'businessName').lean(),
  ])
  return { customer: customerUser, manager: managerUser, business: profile?.businessName ?? 'The caterer' }
}

function toCustomer(booking, message) {
  return notify({ ...message, user: booking.customer, link: `/dashboard/customer/bookings/${booking._id}` })
}

function toManager(booking, message) {
  return notify({ ...message, user: booking.manager, link: `/dashboard/manager/bookings/${booking._id}` })
}

function describe({ packageSnapshot, eventDate }) {
  return `${packageSnapshot.name} on ${formatEventDate(eventDate)}`
}

export function announceRequest(booking) {
  return announce('request submitted', async () => {
    const people = await findPeople(booking)
    return [
      toManager(booking, {
        type: 'booking_requested',
        title: 'New booking request',
        message: `${people.customer.name} asks for ${describe(booking)}, ${booking.guests} guests.`,
      }),
      sendEmail({ to: people.customer.email, ...requestSentEmail(booking, people) }),
      sendEmail({ to: people.manager.email, ...newRequestEmail(booking, people) }),
    ]
  })
}

export function announceCancellation(booking) {
  return announce('request cancelled', async () => {
    const { customer } = await findPeople(booking)
    return toManager(booking, {
      type: 'booking_cancelled',
      title: 'Request cancelled',
      message: `${customer.name} cancelled the request for ${describe(booking)}.`,
    })
  })
}

export function announceAcceptance(booking) {
  return announce('booking accepted', async () => {
    const people = await findPeople(booking)
    return [
      toCustomer(booking, {
        type: 'booking_accepted',
        title: 'Booking accepted',
        message: `${people.business} accepted your booking: ${describe(booking)}. You pay after the event.`,
      }),
      sendEmail({ to: people.customer.email, ...bookingAcceptedEmail(booking, people) }),
    ]
  })
}

export function announceRejection(booking) {
  return announce('booking rejected', async () => {
    const people = await findPeople(booking)
    return [
      toCustomer(booking, {
        type: 'booking_rejected',
        title: 'Booking rejected',
        message: `${people.business} cannot take your booking: ${describe(booking)}. Open it to read the reason.`,
      }),
      sendEmail({ to: people.customer.email, ...bookingRejectedEmail(booking, people) }),
    ]
  })
}

const STEP_MESSAGES = {
  preparation: { title: 'Preparation has started', getText: (what) => `Your caterer is preparing ${what}.` },
  in_progress: { title: 'Your event is in progress', getText: (what) => `Now being served: ${what}.` },
}

/** Every step has its own message. The last one asks for the payment. */
export function announceProgress(booking) {
  return announce(`booking ${booking.status}`, async () => {
    if (booking.status === 'completed') {
      const people = await findPeople(booking)
      return [
        toCustomer(booking, {
          type: 'booking_completed',
          title: 'Event completed. Payment is due',
          message: `Please pay ${formatTaka(booking.total)} for ${describe(booking)}.`,
        }),
        sendEmail({ to: people.customer.email, ...paymentDueEmail(booking, people) }),
      ]
    }
    const { title, getText } = STEP_MESSAGES[booking.status]
    return toCustomer(booking, { type: 'booking_progress', title, message: getText(describe(booking)) })
  })
}

export function announcePayment(booking, payment) {
  return announce('payment received', async () => {
    const people = await findPeople(booking)
    const amount = formatTaka(booking.total)
    return [
      toCustomer(booking, {
        type: 'payment_received',
        title: 'Payment received',
        message: `We received ${amount} for ${describe(booking)}. Thank you.`,
      }),
      toManager(booking, {
        type: 'payment_received',
        title: 'Payment received',
        message: `${people.customer.name} paid ${amount} for ${describe(booking)}.`,
      }),
      sendEmail({ to: people.customer.email, ...paymentReceivedEmail(booking, people, payment) }),
    ]
  })
}

export function announceReview(booking, { rating }) {
  return announce('new review', async () => {
    const { customer } = await findPeople(booking)
    return toManager(booking, {
      type: 'review_added',
      title: 'New review',
      message: `${customer.name} rated ${booking.packageSnapshot.name} ${rating} out of 5.`,
    })
  })
}

export function announceIssue(booking) {
  return announce('issue reported', async () => {
    const { customer } = await findPeople(booking)
    return notifyAdmins({
      type: 'issue_opened',
      title: 'New issue reported',
      message: `${customer.name} reported an issue with ${describe(booking)}.`,
      link: `/dashboard/admin/bookings/${booking._id}`,
    })
  })
}

export function announceIssueAnswer(booking) {
  return announce('issue resolved', () => toCustomer(booking, {
    type: 'issue_resolved',
    title: 'Your issue was answered',
    message: `CaterPro answered your issue with ${describe(booking)}.`,
  }))
}
