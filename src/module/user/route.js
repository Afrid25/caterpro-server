import express, { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { loadUser, verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { changeRole, getUser, listCustomers } from './adminController.js'
import { getMe, updateMe, uploadMyImage } from './controller.js'
import { changeRoleSchema, listCustomersSchema, updateMeSchema, userParamsSchema } from './validation.js'

// Vercel refuses a body above 4.5 MB.
const readImage = express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '4mb' })

export const userRouter = Router()

userRouter.get('/me', verifyToken, loadUser, getMe)
userRouter.patch('/me', verifyToken, verifyRole(), validate({ body: updateMeSchema }), updateMe)
// The role check runs first, so only a logged-in user can send a large body.
userRouter.post('/me/images', verifyToken, verifyRole(), readImage, uploadMyImage)

userRouter.get('/', verifyToken, verifyRole('admin'), validate({ query: listCustomersSchema }), listCustomers)
userRouter.get('/:id', verifyToken, verifyRole('admin'), validate({ params: userParamsSchema }), getUser)
userRouter.patch(
  '/:id/role',
  verifyToken,
  verifyRole('admin'),
  validate({ params: userParamsSchema, body: changeRoleSchema }),
  changeRole,
)
