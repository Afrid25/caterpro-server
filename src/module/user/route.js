import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { loadUser, verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { getMe, updateMe } from './controller.js'
import { updateMeSchema } from './validation.js'

export const userRouter = Router()

userRouter.get('/me', verifyToken, loadUser, getMe)
userRouter.patch('/me', verifyToken, verifyRole(), validate({ body: updateMeSchema }), updateMe)
