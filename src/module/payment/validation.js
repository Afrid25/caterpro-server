import { z } from 'zod'
import { idField } from '../../utils/fields.js'

// Not strict on purpose: an amount or status in the body is dropped and never read.
export const checkoutSchema = z.object({ bookingId: z.string('Choose a booking.').pipe(idField) })

export const paymentParamsSchema = z.object({ id: idField })

export const verifySchema = z.object({
  sessionId: z.string('The payment number is missing.').trim().min(1, 'The payment number is missing.').max(200, 'This payment number is not valid.'),
})
