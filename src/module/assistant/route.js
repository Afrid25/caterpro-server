import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { readUsage, sendMessage } from './controller.js'
import { messageSchema } from './validation.js'

export const assistantRouter = Router()

assistantRouter.use(verifyToken, verifyRole())

assistantRouter.get('/usage', readUsage)
assistantRouter.post('/messages', validate({ body: messageSchema }), sendMessage)
