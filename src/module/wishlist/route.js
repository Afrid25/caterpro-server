import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { listWishlist, removePackage, savePackage } from './controller.js'
import { wishlistParamsSchema } from './validation.js'

export const wishlistRouter = Router()

wishlistRouter.use(verifyToken, verifyRole('customer'))

wishlistRouter.get('/', listWishlist)
wishlistRouter.put('/:packageId', validate({ params: wishlistParamsSchema }), savePackage)
wishlistRouter.delete('/:packageId', validate({ params: wishlistParamsSchema }), removePackage)
