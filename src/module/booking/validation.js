import { z } from 'zod'
import { idField, textField } from '../../utils/fields.js'
import { EVENT_TYPES } from './model.js'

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
