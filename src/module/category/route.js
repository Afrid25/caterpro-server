import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { createCategory, deleteCategory, listCategories, updateCategory } from './controller.js'
import { categoryParamsSchema, createCategorySchema, updateCategorySchema } from './validation.js'

export const categoryRouter = Router()

categoryRouter.get('/', listCategories)

categoryRouter.use(verifyToken, verifyRole('admin'))

categoryRouter.post('/', validate({ body: createCategorySchema }), createCategory)
categoryRouter.patch('/:id', validate({ params: categoryParamsSchema, body: updateCategorySchema }), updateCategory)
categoryRouter.delete('/:id', validate({ params: categoryParamsSchema }), deleteCategory)
