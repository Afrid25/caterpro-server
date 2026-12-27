import { AppError } from '../../utils/AppError.js'
import { sendSuccess } from '../../utils/sendSuccess.js'
import { Package } from '../package/model.js'
import { publicPackageFilter } from '../package/queries.js'
import { Category, NAME_COLLATION } from './model.js'
import { createSlug } from './slug.js'

const DUPLICATE_KEY_CODE = 11000

function toCategory(category, packageCount) {
  return {
    id: category._id.toString(),
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image,
    packageCount,
  }
}

function toNameError(error) {
  if (error?.code !== DUPLICATE_KEY_CODE || !error.keyPattern?.name) return error
  return new AppError(409, 'NAME_TAKEN', 'A category with this name already exists.')
}

function notFound() {
  return new AppError(404, 'NOT_FOUND', 'This category does not exist.')
}

// The packages that the public list shows, so the number matches what a visitor finds.
async function countListedPackages(filter = {}) {
  const rows = await Package.aggregate([
    { $match: { ...await publicPackageFilter(), isAvailable: true, ...filter } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ])
  return new Map(rows.map(({ _id, count }) => [_id.toString(), count]))
}

export async function listCategories(req, res) {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ name: 1 }).collation(NAME_COLLATION).lean(),
    countListedPackages(),
  ])
  sendSuccess(res, categories.map((category) => toCategory(category, counts.get(category._id.toString()) ?? 0)))
}

export async function createCategory(req, res) {
  const slug = await createSlug(req.valid.body.name)
  const category = await Category.create({ ...req.valid.body, slug }).catch((error) => { throw toNameError(error) })
  sendSuccess(res, toCategory(category, 0), { status: 201 })
}

// The slug stays the same, so saved links keep working.
export async function updateCategory(req, res) {
  const category = await Category.findByIdAndUpdate(
    req.valid.params.id,
    { $set: req.valid.body },
    { returnDocument: 'after' },
  ).lean().catch((error) => { throw toNameError(error) })
  if (!category) throw notFound()

  const counts = await countListedPackages({ category: category._id })
  sendSuccess(res, toCategory(category, counts.get(category._id.toString()) ?? 0))
}

export async function deleteCategory(req, res) {
  const category = await Category.findById(req.valid.params.id).lean()
  if (!category) throw notFound()

  const packageCount = await Package.countDocuments({ category: category._id })
  if (packageCount > 0) {
    const packages = packageCount === 1 ? '1 package uses' : `${packageCount} packages use`
    throw new AppError(409, 'CATEGORY_IN_USE', `${packages} this category, so it cannot be deleted.`)
  }

  await Category.deleteOne({ _id: category._id })
  sendSuccess(res, { id: category._id.toString() })
}
