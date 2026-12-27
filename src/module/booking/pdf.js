import { readFileSync } from 'node:fs'
import PDFDocument from 'pdfkit'
import { formatEventDate, getDhakaDate } from '../../utils/dates.js'
import { formatTaka } from '../../utils/formatTaka.js'

// Written out in full, so the build of the host finds these files and keeps them.
// The fonts have Bangla letters and ৳. The built-in PDF fonts have neither.
const FONTS = {
  regular: readFileSync(new URL('../../assets/fonts/HindSiliguri-Regular.ttf', import.meta.url)),
  bold: readFileSync(new URL('../../assets/fonts/HindSiliguri-SemiBold.ttf', import.meta.url)),
}
const LOGO = readFileSync(new URL('../../assets/logo.png', import.meta.url))

const MARGIN = 50
const FOOTER_SPACE = 40
const LOGO_WIDTH = 110
const LABEL_WIDTH = 130
const COLORS = { text: '#1f2328', muted: '#5f6670', line: '#d9dce1' }

/** The states in which the caterer has accepted the booking. */
export const PDF_STATUSES = ['confirmed', 'preparation', 'in_progress', 'completed']

const STATUS_LABELS = {
  confirmed: 'Confirmed',
  preparation: 'Preparation',
  in_progress: 'In progress',
  completed: 'Completed',
}

export function getBookingNumber({ id }) {
  return id.slice(-8).toUpperCase()
}

function getPaymentLabel({ status, paymentStatus }) {
  if (paymentStatus === 'paid') return 'Paid'
  if (paymentStatus === 'refunded') return 'Refunded'
  return status === 'completed' ? 'Awaiting payment' : 'Pays after the event'
}

const getContentWidth = (doc) => doc.page.width - MARGIN * 2

function startNewPageIfNeeded(doc, height) {
  if (doc.y + height > doc.page.height - doc.page.margins.bottom) doc.addPage()
}

function addLine(doc) {
  doc.moveTo(MARGIN, doc.y).lineTo(MARGIN + getContentWidth(doc), doc.y).lineWidth(0.7).stroke(COLORS.line)
  doc.y += 10
}

function addHeader(doc, booking) {
  const top = doc.y
  doc.image(LOGO, MARGIN, top, { width: LOGO_WIDTH })
  const right = { width: getContentWidth(doc), align: 'right' }
  doc.font('bold').fontSize(18).fillColor(COLORS.text).text('Booking Confirmation', MARGIN, top, right)
  doc.font('regular').fontSize(10).fillColor(COLORS.muted)
    .text(`Booking number: ${getBookingNumber(booking)}`, right)
    .text(`Created on ${formatEventDate(getDhakaDate())}`, right)
  doc.y = top + 65
  addLine(doc)
}

function addTitle(doc, title) {
  startNewPageIfNeeded(doc, 60)
  doc.moveDown(0.5).font('bold').fontSize(12).fillColor(COLORS.text).text(title, MARGIN).moveDown(0.2)
}

function addFact(doc, [label, value]) {
  const width = getContentWidth(doc) - LABEL_WIDTH
  doc.font('regular').fontSize(10.5)
  const height = doc.heightOfString(value, { width })
  startNewPageIfNeeded(doc, height)
  const { y } = doc
  doc.fillColor(COLORS.muted).text(label, MARGIN, y, { width: LABEL_WIDTH })
  doc.fillColor(COLORS.text).text(value, MARGIN + LABEL_WIDTH, y, { width })
  doc.y = y + height + 3
}

function addSection(doc, title, facts) {
  addTitle(doc, title)
  facts.filter(([, value]) => value).forEach((fact) => addFact(doc, fact))
}

function addMenu(doc, menuItems) {
  addTitle(doc, 'Menu')
  const groups = Map.groupBy(menuItems, ({ foodCategory }) => foodCategory)
  groups.forEach((items, category) => addFact(doc, [category, items.map(({ name }) => name).join(', ')]))
}

function addTotal(doc, { pricePerPerson, guests, total }) {
  startNewPageIfNeeded(doc, 80)
  doc.y += 12
  addLine(doc)
  const { y } = doc
  const width = getContentWidth(doc)
  doc.font('regular').fontSize(11).fillColor(COLORS.muted)
    .text(`${formatTaka(pricePerPerson)} per person × ${guests} guests`, MARGIN, y + 4, { width })
  doc.font('bold').fontSize(16).fillColor(COLORS.text).text(`Total ${formatTaka(total)}`, MARGIN, y, { width, align: 'right' })
  doc.y = y + 32
  addLine(doc)
}

function addFooters(doc) {
  const { count } = doc.bufferedPageRange()
  Array.from({ length: count }, (_, index) => index).forEach((index) => {
    doc.switchToPage(index)
    // Text below the bottom margin would start a new page.
    doc.page.margins.bottom = 0
    doc.font('regular').fontSize(9).fillColor(COLORS.muted).text(
      `CaterPro · Fixed price, paid online after the event · Page ${index + 1} of ${count}`,
      MARGIN,
      doc.page.height - MARGIN,
      { width: getContentWidth(doc), align: 'center', lineBreak: false },
    )
  })
}

function toBuffer(doc) {
  return new Promise((resolve, reject) => {
    const chunks = []
    doc.on('data', (chunk) => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
    doc.end()
  })
}

/** The booking document. `booking` is the view of the details endpoint, so its menu and prices are the snapshot. */
export function createBookingPdf(booking) {
  const { customer, manager, payment } = booking
  const doc = new PDFDocument({
    size: 'A4',
    margins: { top: MARGIN, left: MARGIN, right: MARGIN, bottom: MARGIN + FOOTER_SPACE },
    bufferPages: true,
    info: { Title: `CaterPro booking ${getBookingNumber(booking)}`, Author: 'CaterPro' },
  })
  doc.registerFont('regular', FONTS.regular).registerFont('bold', FONTS.bold)

  addHeader(doc, booking)
  addSection(doc, 'Customer', [['Name', customer?.name], ['Phone', customer?.phone], ['Email', customer?.email]])
  addSection(doc, 'Caterer', [['Business', manager?.businessName], ['Phone', manager?.contactNumber]])
  addSection(doc, 'Event', [
    ['Event type', booking.eventType],
    ['Date', formatEventDate(booking.eventDate)],
    ['Location', booking.location],
    ['Guests', booking.guests.toLocaleString('en-US')],
    ['Package', booking.package.name],
  ])
  addMenu(doc, booking.package.menuItems)
  addTotal(doc, booking)
  addSection(doc, 'Status', [
    ['Booking', STATUS_LABELS[booking.status]],
    ['Payment', getPaymentLabel(booking)],
    ...(payment?.paidAt ? [
      ['Transaction ID', payment.transactionId],
      ['Paid on', formatEventDate(getDhakaDate(new Date(payment.paidAt)))],
    ] : []),
  ])
  addFooters(doc)
  return toBuffer(doc)
}
