import { z } from 'zod'
import { hasAnyField, imageField, phoneField, textField } from '../../utils/fields.js'

// Strict, so role, isActive or email in the body is refused, not ignored.
export const updateMeSchema = z
  .strictObject({
    name: textField('name', 2, 80),
    image: imageField,
    phone: phoneField,
    address: textField('address', 5, 200),
  })
  .partial()
  .refine(hasAnyField, 'Change at least one field.')
