import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { createReview, listLatestReviews, listPackageReviews } from './controller.js'
import { createReviewSchema, packageReviewsSchema } from './validation.js'

export const reviewRouter = Router()

reviewRouter.get('/', validate({ query: packageReviewsSchema }), listPackageReviews)
reviewRouter.get('/latest', listLatestReviews)
reviewRouter.post('/', verifyToken, verifyRole('customer'), validate({ body: createReviewSchema }), createReview)
