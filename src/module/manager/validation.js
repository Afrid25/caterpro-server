import { z } from 'zod'
import { hasAnyField, imageField, phoneField, textField } from '../../utils/fields.js'

const businessFields = {
  businessName: textField('business name', 2, 80),
  description: textField('description', 20, 1000),
  contactNumber: phoneField,
  address: textField('address', 5, 200),
}

export const applySchema = z.strictObject({ ...businessFields, image: imageField.optional() })

export const updateProfileSchema = z
  .strictObject({ ...businessFields, image: imageField })
  .partial()
  .refine(hasAnyField, 'Change at least one field.')
