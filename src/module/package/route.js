import { Router } from 'express'
import { validate } from '../../middleware/validate.js'
import { verifyRole } from '../../middleware/verifyRole.js'
import { verifyToken } from '../../middleware/verifyToken.js'
import { createPackage, deletePackage, getManagedPackage, listMyPackages, updatePackage } from './controller.js'
import { getPackage, listFeaturedPackages, listPackages } from './publicController.js'
import {
  createPackageSchema,
  listPackagesSchema,
  myPackagesSchema,
  packageParamsSchema,
  updatePackageSchema,
} from './validation.js'

export const packageRouter = Router()

const managerOnly = [verifyToken, verifyRole('manager')]
const ownerOrAdmin = [verifyToken, verifyRole('manager', 'admin')]

packageRouter.get('/', validate({ query: listPackagesSchema }), listPackages)
packageRouter.get('/featured', listFeaturedPackages)
packageRouter.get('/mine', managerOnly, validate({ query: myPackagesSchema }), listMyPackages)
packageRouter.post('/', managerOnly, validate({ body: createPackageSchema }), createPackage)

// Below the fixed addresses, or Express would read `mine` as an id.
packageRouter.get('/:id', validate({ params: packageParamsSchema }), getPackage)
packageRouter.get('/:id/manage', ownerOrAdmin, validate({ params: packageParamsSchema }), getManagedPackage)
packageRouter.patch(
  '/:id',
  ownerOrAdmin,
  validate({ params: packageParamsSchema, body: updatePackageSchema }),
  updatePackage,
)
packageRouter.delete('/:id', ownerOrAdmin, validate({ params: packageParamsSchema }), deletePackage)
