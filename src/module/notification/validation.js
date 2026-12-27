import { z } from 'zod'
import { idField } from '../../utils/fields.js'

export const notificationParamsSchema = z.object({ id: idField })
