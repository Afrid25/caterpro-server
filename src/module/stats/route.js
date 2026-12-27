import { Router } from 'express'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { getCustomerStats } from './controller.js'

// These paths take no query. The numbers follow the role and the user of the token.
export const statsRouter = Router()

statsRouter.use(verifyToken)

statsRouter.get('/customer', verifyRole('customer'), getCustomerStats)
