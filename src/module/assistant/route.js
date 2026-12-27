import { Router } from 'express'
import { limitRequests } from '../../middleware/limitRequests.js'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { readUsage, sendMessage } from './controller.js'
import { messageSchema } from './validation.js'

export const assistantRouter = Router()

assistantRouter.use(verifyToken, verifyRole())

assistantRouter.get('/usage', readUsage)
// Next to the daily limit: it also counts messages that fail or are refused.
assistantRouter.post('/messages', limitRequests('assistant', 15), validate({ body: messageSchema }), sendMessage)
