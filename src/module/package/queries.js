import { escapeRegex } from '../../utils/escapeRegex.js'
import { buildMeta, getSkip } from '../../utils/pagination.js'
import { Category } from '../category/model.js'
import { User } from '../user/model.js'
import { Package } from './model.js'

export const NEWEST_FIRST = { createdAt: -1, _id: -1 }

// `_id` breaks ties. Without it, equal prices can repeat or vanish between pages.
export const SORTS = {
  newest: NEWEST_FIRST,
  price_asc: { pricePerPerson: 1, _id: 1 },
  price_desc: { pricePerPerson: -1, _id: -1 },
}

/** An admin reaches every package. A manager reaches only their own, and archived ones are gone. */
export function ownerFilter(user, id) {
  if (user.role === 'admin') return { _id: id }
  return { _id: id, manager: user._id, isArchived: false }
}

/** What visitors may see: not hidden, not archived, and the manager is active. */
export async function publicPackageFilter() {
  const activeIds = await User.distinct('_id', { role: 'manager', isActive: { $ne: false } })
  return { isHidden: false, isArchived: false, manager: { $in: activeIds } }
}

export function nameFilter(search) {
  return search ? { name: { $regex: escapeRegex(search), $options: 'i' } } : {}
}

function priceFilter(minPrice, maxPrice) {
  const range = {
    ...(minPrice !== undefined && { $gte: minPrice }),
    ...(maxPrice !== undefined && { $lte: maxPrice }),
  }
  return Object.keys(range).length > 0 ? { pricePerPerson: range } : {}
}

// Every package has a category, so `null` matches nothing: an unknown slug gives an empty list.
async function categoryFilter(slug) {
  if (!slug) return {}
  const category = await Category.findOne({ slug }, '_id').lean()
  return { category: category?._id ?? null }
}

/** The filters that a visitor chose, as one MongoDB filter. */
export async function buildListFilter({ search, category, minPrice, maxPrice }) {
  return {
    ...nameFilter(search),
    ...priceFilter(minPrice, maxPrice),
    ...await categoryFilter(category),
  }
}

/** One page of packages, and the total after the filters. */
export async function findPage(filter, { sort = NEWEST_FIRST, page, limit }) {
  const [packages, total] = await Promise.all([
    Package.find(filter).sort(sort).skip(getSkip({ page, limit })).limit(limit).lean(),
    Package.countDocuments(filter),
  ])
  return { packages, meta: buildMeta({ page, limit }, total) }
}
