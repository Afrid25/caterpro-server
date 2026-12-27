import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import {
  addManager,
  approveManager,
  getManager,
  listManagers,
  rejectManager,
  setManagerActive,
} from './adminController.js'
import { applyAsPartner, getMyApplication, getMyProfile, updateMyProfile } from './controller.js'
import {
  activeSchema,
  addManagerSchema,
  applySchema,
  listManagersSchema,
  managerParamsSchema,
  rejectSchema,
  updateProfileSchema,
} from './validation.js'

export const managerRouter = Router()

managerRouter.use(verifyToken)

managerRouter.post('/apply', verifyRole('customer'), validate({ body: applySchema }), applyAsPartner)
managerRouter.get('/application', verifyRole('customer'), getMyApplication)
managerRouter.get('/me', verifyRole('manager'), getMyProfile)
managerRouter.patch('/me', verifyRole('manager'), validate({ body: updateProfileSchema }), updateMyProfile)

// Everything below is for admins. The fixed paths above must stay first, or /:userId would catch them.
managerRouter.use(verifyRole('admin'))

managerRouter.get('/', validate({ query: listManagersSchema }), listManagers)
managerRouter.post('/', validate({ body: addManagerSchema }), addManager)
managerRouter.get('/:userId', validate({ params: managerParamsSchema }), getManager)
managerRouter.patch('/:userId/approve', validate({ params: managerParamsSchema }), approveManager)
managerRouter.patch('/:userId/reject', validate({ params: managerParamsSchema, body: rejectSchema }), rejectManager)
managerRouter.patch('/:userId/active', validate({ params: managerParamsSchema, body: activeSchema }), setManagerActive)
