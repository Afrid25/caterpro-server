import { AppError } from '../../utils/AppError.js'
import { sendSuccess } from '../../utils/sendSuccess.js'
import { Booking } from '../booking/model.js'
import { Category } from '../category/model.js'
import { WishlistItem } from '../wishlist/model.js'
import { Package } from './model.js'
import { findPage, nameFilter, ownerFilter } from './queries.js'
import { toManagedPackages } from './view.js'

// Also the answer for another manager's package, so nobody learns that it exists.
export function notFound() {
  return new AppError(404, 'NOT_FOUND', 'This package does not exist.')
}

async function toStoredFields({ categoryId, ...fields }) {
  if (categoryId === undefined) return fields
  if (!await Category.exists({ _id: categoryId })) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', {
      categoryId: 'This category does not exist. Choose another one.',
    })
  }
  return { ...fields, category: categoryId }
}

export async function sendManaged(res, item, options) {
  if (!item) throw notFound()
  const [view] = await toManagedPackages([item])
  sendSuccess(res, view, options)
}

export async function listMyPackages(req, res) {
  const { search, page, limit } = req.valid.query
  const filter = { manager: req.user._id, isArchived: false, ...nameFilter(search) }
  const { packages, meta } = await findPage(filter, { page, limit })
  sendSuccess(res, await toManagedPackages(packages), { meta })
}

export async function getManagedPackage(req, res) {
  await sendManaged(res, await Package.findOne(ownerFilter(req.user, req.valid.params.id)).lean())
}

export async function createPackage(req, res) {
  const fields = await toStoredFields(req.valid.body)
  const item = await Package.create({ ...fields, manager: req.user._id })
  await sendManaged(res, item.toObject(), { status: 201 })
}

export async function updatePackage(req, res) {
  const fields = await toStoredFields(req.valid.body)
  const item = await Package.findOneAndUpdate(
    ownerFilter(req.user, req.valid.params.id),
    { $set: fields },
    { returnDocument: 'after' },
  ).lean()
  await sendManaged(res, item)
}

// A booking that arrives in between is safe: it holds its own copy of the package.
export async function deletePackage(req, res) {
  const filter = ownerFilter(req.user, req.valid.params.id)
  const item = await Package.findOne(filter, '_id').lean()
  if (!item) throw notFound()

  const isBooked = Boolean(await Booking.exists({ package: item._id }))
  if (isBooked) await Package.updateOne(filter, { $set: { isArchived: true } })
  else {
    await Package.deleteOne(filter)
    await WishlistItem.deleteMany({ package: item._id })
  }

  sendSuccess(res, { id: item._id.toString(), result: isBooked ? 'archived' : 'deleted' })
}
