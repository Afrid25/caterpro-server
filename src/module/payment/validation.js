import { z } from 'zod'
import { idField } from '../../utils/fields.js'

// Not strict on purpose: an amount or status in the body is dropped and never read.
export const checkoutSchema = z.object({ bookingId: z.string('Choose a booking.').pipe(idField) })
