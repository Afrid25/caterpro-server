import { z } from 'zod'
import { idField, searchField } from '../../utils/fields.js'
import { paginationFields } from '../../utils/pagination.js'
import { PAYMENT_STATUSES } from '../booking/model.js'

// Not strict on purpose: an amount or status in the body is dropped and never read.
export const checkoutSchema = z.object({ bookingId: z.string('Choose a booking.').pipe(idField) })

export const paymentParamsSchema = z.object({ id: idField })

const listFields = { status: z.enum(PAYMENT_STATUSES).optional(), ...paginationFields }

export const ownPaymentsSchema = z.strictObject(listFields)

export const allPaymentsSchema = z.strictObject({
  ...listFields,
  managerId: idField.optional(),
  search: searchField,
})

export const verifySchema = z.object({
  sessionId: z.string('The payment number is missing.').trim().min(1, 'The payment number is missing.').max(200, 'This payment number is not valid.'),
})
