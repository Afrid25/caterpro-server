import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { listNotifications, readAllNotifications, readNotification } from './controller.js'
import { notificationParamsSchema } from './validation.js'

export const notificationRouter = Router()

notificationRouter.use(verifyToken, verifyRole())

notificationRouter.get('/', listNotifications)
notificationRouter.patch('/read-all', readAllNotifications)
notificationRouter.patch('/:id/read', validate({ params: notificationParamsSchema }), readNotification)
