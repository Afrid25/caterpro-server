import { Router } from 'express'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { getAdminStats, getCustomerStats, getManagerStats } from './controller.js'

// These paths take no query. The numbers follow the role and the user of the token.
export const statsRouter = Router()

statsRouter.use(verifyToken)

statsRouter.get('/customer', verifyRole('customer'), getCustomerStats)
statsRouter.get('/manager', verifyRole('manager'), getManagerStats)
statsRouter.get('/admin', verifyRole('admin'), getAdminStats)
