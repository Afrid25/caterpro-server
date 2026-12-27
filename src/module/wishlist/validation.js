import { z } from 'zod'
import { idField } from '../../utils/fields.js'

export const wishlistParamsSchema = z.object({ packageId: idField })
