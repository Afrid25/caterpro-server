import { z } from 'zod'
import { idField, textField } from '../../utils/fields.js'
import { paginationFields } from '../../utils/pagination.js'

const RATING_MESSAGE = 'Choose a rating from 1 to 5.'

export const createReviewSchema = z.strictObject({
  bookingId: idField,
  rating: z.int(RATING_MESSAGE).min(1, RATING_MESSAGE).max(5, RATING_MESSAGE),
  comment: textField('comment', 10, 500),
})

export const packageReviewsSchema = z.strictObject({ packageId: idField, ...paginationFields })
