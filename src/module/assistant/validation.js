import { z } from 'zod'
import { textField } from '../../utils/fields.js'
import { MAX_BUDGET, MAX_GUESTS, MIN_BUDGET } from './parseNeeds.js'

const MAX_HISTORY = 6

const needsSchema = z.strictObject({
  eventType: z.string().trim().max(40).optional(),
  guests: z
    .number('Enter the number of guests.')
    .int('Enter a whole number of guests.')
    .min(1, 'Enter the number of guests.')
    .max(MAX_GUESTS, `Use at most ${MAX_GUESTS.toLocaleString('en-US')} guests.`)
    .optional(),
  budget: z
    .number('Enter the budget.')
    .int('Enter the budget without decimals.')
    .min(MIN_BUDGET, `The budget must be at least ৳${MIN_BUDGET}.`)
    .max(MAX_BUDGET, 'This budget is too large.')
    .optional(),
  preferences: z.string().trim().max(200, 'Use at most 200 characters for the food preferences.').optional(),
})

export const messageSchema = z.strictObject({
  message: textField('message', 1, 500),
  needs: needsSchema.default({}),
  history: z
    .array(z.strictObject({ from: z.enum(['user', 'assistant']), text: z.string().trim().min(1).max(1000) }))
    .max(MAX_HISTORY)
    .default([]),
})
