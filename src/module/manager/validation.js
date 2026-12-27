import { z } from 'zod'
import { hasAnyField, idField, imageField, phoneField, searchField, textField } from '../../utils/fields.js'
import { paginationFields } from '../../utils/pagination.js'
import { PROFILE_STATUSES } from './model.js'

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

export const managerParamsSchema = z.object({ userId: idField })

export const listManagersSchema = z.strictObject({
  status: z.enum(PROFILE_STATUSES).optional(),
  isActive: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
  search: searchField,
  ...paginationFields,
})

// BetterAuth saves every email in lower case.
export const addManagerSchema = z.strictObject({
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address.')),
  ...businessFields,
})

export const rejectSchema = z.strictObject({ reason: textField('reason', 5, 300) })

export const activeSchema = z.strictObject({ isActive: z.boolean('Choose active or not active.') })
