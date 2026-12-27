import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { applyAsPartner, getMyApplication, getMyProfile, updateMyProfile } from './controller.js'
import { applySchema, updateProfileSchema } from './validation.js'

export const managerRouter = Router()

managerRouter.use(verifyToken)

managerRouter.post('/apply', verifyRole('customer'), validate({ body: applySchema }), applyAsPartner)
managerRouter.get('/application', verifyRole('customer'), getMyApplication)
managerRouter.get('/me', verifyRole('manager'), getMyProfile)
managerRouter.patch('/me', verifyRole('manager'), validate({ body: updateProfileSchema }), updateMyProfile)
