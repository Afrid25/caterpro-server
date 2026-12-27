import { Router } from 'express'
import { loadUser } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { getMe } from './controller.js'

export const userRouter = Router()

userRouter.get('/me', verifyToken, loadUser, getMe)
