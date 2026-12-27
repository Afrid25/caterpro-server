import { AppError } from '../../utils/AppError.js'
import { sendSuccess } from '../../utils/sendSuccess.js'
import { Package } from '../package/model.js'
import { publicPackageFilter } from '../package/queries.js'
import { toCards } from '../package/view.js'
import { WishlistItem } from './model.js'

const DUPLICATE_KEY_CODE = 11000

/** Cards of the saved packages, newest first. One that visitors cannot open now has `isPublic: false`. */
export async function listWishlist(req, res) {
  const items = await WishlistItem.find({ user: req.user._id }).sort({ createdAt: -1, _id: -1 }).lean()
  const ids = items.map((item) => item.package)
  const [packages, publicIds] = await Promise.all([
    Package.find({ _id: { $in: ids } }).lean(),
    Package.distinct('_id', { ...await publicPackageFilter(), _id: { $in: ids } }),
  ])

  const cards = new Map((await toCards(packages)).map((card) => [card.id, card]))
  const visible = new Set(publicIds.map(String))
  sendSuccess(res, ids.map(String).filter((id) => cards.has(id)).map((id) => ({
    ...cards.get(id),
    isPublic: visible.has(id),
  })))
}

export async function savePackage(req, res) {
  const { packageId } = req.valid.params
  if (!await Package.exists({ ...await publicPackageFilter(), _id: packageId })) {
    throw new AppError(404, 'NOT_FOUND', 'This package does not exist.')
  }

  const item = { user: req.user._id, package: packageId }
  await WishlistItem.updateOne(item, { $setOnInsert: item }, { upsert: true }).catch((error) => {
    // Another request saved it at the same moment, which is what was asked for.
    if (error?.code !== DUPLICATE_KEY_CODE) throw error
  })
  sendSuccess(res, { packageId, isSaved: true })
}

export async function removePackage(req, res) {
  const { packageId } = req.valid.params
  await WishlistItem.deleteOne({ user: req.user._id, package: packageId })
  sendSuccess(res, { packageId, isSaved: false })
}
