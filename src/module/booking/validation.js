import { z } from 'zod'
import { idField, searchField, textField } from '../../utils/fields.js'
import { paginationFields } from '../../utils/pagination.js'
import { BOOKING_STATUSES, EVENT_TYPES, PAYMENT_STATUSES } from './model.js'

const MAX_GUESTS = 10_000

// Not strict on purpose: a price, total or status in the body is dropped and never read.
export const createBookingSchema = z.object({
  requestId: z.uuid('Open the booking form again.'),
  packageId: z.string('Choose a package.').pipe(idField),
  eventType: z.enum(EVENT_TYPES, 'Choose an event type.'),
  eventDate: z.iso.date('Choose a date.'),
  location: textField('event location', 5, 200),
  guests: z
    .number('Enter the number of guests.')
    .int('Enter a whole number of guests.')
    .min(1, 'Enter the number of guests.')
    .max(MAX_GUESTS, `Use at most ${MAX_GUESTS.toLocaleString('en-US')} guests.`),
  specialRequirements: z.string().trim().max(1000, 'Use at most 1000 characters.').default(''),
})

export const bookingParamsSchema = z.object({ id: idField })

// One or more states with commas between them, such as `confirmed,preparation`.
const statusList = z
  .string()
  .transform((value) => value.split(','))
  .pipe(z.array(z.enum(BOOKING_STATUSES)))
  .optional()

const paymentFilter = z.enum([...PAYMENT_STATUSES, 'awaiting']).optional()
const yesOrNo = z.enum(['true', 'false']).transform((value) => value === 'true').optional()

export const myBookingsSchema = z.strictObject({
  status: statusList,
  paymentStatus: paymentFilter,
  ...paginationFields,
})

export const managedBookingsSchema = z.strictObject({
  status: statusList,
  search: searchField,
  ...paginationFields,
})

export const allBookingsSchema = z.strictObject({
  status: statusList,
  paymentStatus: paymentFilter,
  managerId: idField.optional(),
  eventDate: z.iso.date().optional(),
  hasOpenIssue: yesOrNo,
  isFraudulent: yesOrNo,
  search: searchField,
  ...paginationFields,
})

export const rejectBookingSchema = z.strictObject({ reason: textField('reason', 5, 300) })
