import { z } from 'zod'
import { hasAnyField, idField, imageField, phoneField, searchField, textField } from '../../utils/fields.js'
import { paginationFields } from '../../utils/pagination.js'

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

export const userParamsSchema = z.object({ id: idField })

export const listCustomersSchema = z.strictObject({ search: searchField, ...paginationFields })

export const changeRoleSchema = z.discriminatedUnion('role', [
  z.strictObject({ role: z.literal('admin') }),
  z.strictObject({
    role: z.literal('manager'),
    businessName: textField('business name', 2, 80).optional(),
    contactNumber: phoneField.optional(),
  }),
], 'Choose manager or admin.')
