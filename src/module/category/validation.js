import { z } from 'zod'
import { hasAnyField, idField, imageField, textField } from '../../utils/fields.js'

const categoryBody = z.strictObject({
  name: textField('name', 2, 40).regex(/[\p{L}\p{N}]/u, 'Use at least one letter or number.'),
  description: textField('description', 5, 200),
  image: imageField,
})

export const createCategorySchema = categoryBody

export const updateCategorySchema = categoryBody.partial().refine(hasAnyField, 'Change at least one field.')

export const categoryParamsSchema = z.object({ id: idField })
