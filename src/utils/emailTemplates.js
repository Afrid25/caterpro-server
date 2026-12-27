import { env } from '../config/env.js'
import { formatEventDate } from './dates.js'
import { formatTaka } from './formatTaka.js'

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ENTITIES[character])
}

function toHtmlRow([label, value]) {
  return `<tr>
<td style="padding:8px 16px 8px 0;color:#635a58;vertical-align:top;white-space:nowrap">${escapeHtml(label)}</td>
<td style="padding:8px 0;font-weight:600;word-break:break-word">${escapeHtml(value)}</td>
</tr>`
}

function toHtml({ title, intro, rows, button, url }) {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:24px 12px;background:#f4f3f2;color:#241d1c;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px">
<tr><td style="padding:24px 24px 0;font-size:20px;font-weight:700">Cater<span style="color:#c42b1c">Pro</span></td></tr>
<tr><td style="padding:16px 24px 24px">
<h1 style="margin:0 0 12px;font-size:24px;line-height:1.25">${escapeHtml(title)}</h1>
<p style="margin:0 0 16px">${escapeHtml(intro)}</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 24px;font-size:15px">${rows.map(toHtmlRow).join('')}</table>
<a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 20px;background:#c42b1c;color:#ffffff;border-radius:8px;font-weight:600;text-decoration:none">${escapeHtml(button)}</a>
</td></tr></table>
<p style="margin:16px 0 0;color:#635a58;font-size:13px">You get this email because of a booking on CaterPro.</p>
</td></tr></table>
</body>
</html>`
}

// `link` is a path inside the client. The address in front of it comes from the environment.
function toEmail({ subject, link, ...content }) {
  const url = `${env.CLIENT_URL}${link}`
  const { title, intro, rows, button } = content
  const text = [title, intro, rows.map(([label, value]) => `${label}: ${value}`).join('\n'), `${button}: ${url}`]
  return { subject, html: toHtml({ ...content, url }), text: text.join('\n\n') }
}

function getEventRows({ packageSnapshot, eventDate, location, guests, total }) {
  return [
    ['Package', packageSnapshot.name],
    ['Date', formatEventDate(eventDate)],
    ['Location', location],
    ['Guests', guests],
    ['Total', formatTaka(total)],
  ]
}

function getCustomerLink({ _id }) {
  return `/dashboard/customer/bookings/${_id}`
}

export function requestSentEmail(booking, { customer, business }) {
  return toEmail({
    subject: 'We sent your booking request',
    title: 'Your request is sent',
    intro: `Hello ${customer.name}, ${business} has your request and will answer it soon. You pay only after the event.`,
    rows: getEventRows(booking),
    button: 'See your booking',
    link: getCustomerLink(booking),
  })
}

export function newRequestEmail(booking, { customer }) {
  const { specialRequirements } = booking
  return toEmail({
    subject: 'New booking request',
    title: 'You have a new booking request',
    intro: `${customer.name} would like to book you. Please accept or reject the request.`,
    rows: [
      ...getEventRows(booking),
      ...(specialRequirements ? [['Special requirements', specialRequirements]] : []),
    ],
    button: 'Answer the request',
    link: `/dashboard/manager/bookings/${booking._id}`,
  })
}

export function bookingAcceptedEmail(booking, { customer, business }) {
  return toEmail({
    subject: 'Your booking is accepted',
    title: 'Your booking is accepted',
    intro: `Hello ${customer.name}, ${business} will cater your event. You pay after the event.`,
    rows: getEventRows(booking),
    button: 'See your booking',
    link: getCustomerLink(booking),
  })
}

export function bookingRejectedEmail(booking, { customer, business }) {
  return toEmail({
    subject: 'Your booking request was rejected',
    title: 'Your request was rejected',
    intro: `Hello ${customer.name}, ${business} cannot cater this event. You do not have to pay anything.`,
    rows: [...getEventRows(booking), ['Reason', booking.rejectionReason]],
    button: 'Find another package',
    link: '/packages',
  })
}

export function paymentDueEmail(booking, { customer, business }) {
  return toEmail({
    subject: 'Your event is completed. Please pay now',
    title: 'Your payment is due',
    intro: `Hello ${customer.name}, ${business} completed your event. Please pay ${formatTaka(booking.total)} online.`,
    rows: getEventRows(booking),
    button: 'Pay now',
    link: getCustomerLink(booking),
  })
}

export function paymentReceivedEmail(booking, { customer }, { transactionId }) {
  return toEmail({
    subject: 'We received your payment',
    title: 'Thank you for your payment',
    intro: `Hello ${customer.name}, we received ${formatTaka(booking.total)}. You can review your caterer now.`,
    rows: [...getEventRows(booking), ['Transaction ID', transactionId]],
    button: 'See your booking',
    link: getCustomerLink(booking),
  })
}
