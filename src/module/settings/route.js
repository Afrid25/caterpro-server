import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { getSettings, updateSettings } from './controller.js'
import { updateSettingsSchema } from './validation.js'

export const settingsRouter = Router()

settingsRouter.get('/', getSettings)
settingsRouter.patch('/', verifyToken, verifyRole('admin'), validate({ body: updateSettingsSchema }), updateSettings)
