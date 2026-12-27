import mongoose from 'mongoose'
import { AppError } from '../../utils/AppError.js'
import { sendSuccess } from '../../utils/sendSuccess.js'
import { Category, NAME_COLLATION } from './model.js'
import { createSlug } from './slug.js'

const DUPLICATE_KEY_CODE = 11000

// TODO S05.1: count the public packages with one pipeline. No package can exist before that step.
function toCategory(category) {
  return {
    id: category._id.toString(),
    name: category.name,
    slug: category.slug,
    description: category.description,
    image: category.image,
    packageCount: 0,
  }
}

function toNameError(error) {
  if (error?.code !== DUPLICATE_KEY_CODE || !error.keyPattern?.name) return error
  return new AppError(409, 'NAME_TAKEN', 'A category with this name already exists.')
}

function notFound() {
  return new AppError(404, 'NOT_FOUND', 'This category does not exist.')
}

// TODO S05.1: use the Package model here. It must keep this collection name and the field `category`.
function countPackages(categoryId) {
  return mongoose.connection.collection('packages').countDocuments({ category: categoryId })
}

export async function listCategories(req, res) {
  const categories = await Category.find().sort({ name: 1 }).collation(NAME_COLLATION).lean()
  sendSuccess(res, categories.map(toCategory))
}

export async function createCategory(req, res) {
  const slug = await createSlug(req.valid.body.name)
  const category = await Category.create({ ...req.valid.body, slug }).catch((error) => { throw toNameError(error) })
  sendSuccess(res, toCategory(category), { status: 201 })
}

// The slug stays the same, so saved links keep working.
export async function updateCategory(req, res) {
  const category = await Category.findByIdAndUpdate(
    req.valid.params.id,
    { $set: req.valid.body },
    { returnDocument: 'after' },
  ).lean().catch((error) => { throw toNameError(error) })
  if (!category) throw notFound()

  sendSuccess(res, toCategory(category))
}

export async function deleteCategory(req, res) {
  const category = await Category.findById(req.valid.params.id).lean()
  if (!category) throw notFound()

  const packageCount = await countPackages(category._id)
  if (packageCount > 0) {
    const packages = packageCount === 1 ? '1 package uses' : `${packageCount} packages use`
    throw new AppError(409, 'CATEGORY_IN_USE', `${packages} this category, so it cannot be deleted.`)
  }

  await Category.deleteOne({ _id: category._id })
  sendSuccess(res, { id: category._id.toString() })
}
