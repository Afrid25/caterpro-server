// Usage: node scripts/seed-packages.js <manager email>
// Adds the 12 sample packages that this manager does not have yet. Existing ones are never changed.
import { createHash } from 'node:crypto'
import mongoose from 'mongoose'
import { connectDB } from '../src/config/db.js'
import { Category } from '../src/module/category/model.js'
import { Package } from '../src/module/package/model.js'
import { createPackageSchema } from '../src/module/package/validation.js'
import { User } from '../src/module/user/model.js'
import { copyPhoto } from './copyPhoto.js'
import { PACKAGES, PHOTOS } from './data/packages.js'

const PHOTO_OPTIONS = '?w=1600&q=80&fm=jpg'
const ID_LENGTH = 24

async function findManager(email) {
  if (!email) throw new Error('Give the email of a manager: node scripts/seed-packages.js <email>')
  const user = await User.findOne({ email: email.trim().toLowerCase() }).lean()
  if (!user) throw new Error('No registered user has this email.')
  if (user.role !== 'manager') throw new Error(`This user is a ${user.role}, not a manager.`)
  return user
}

async function findCategoryIds() {
  const categories = await Category.find({}, 'slug').lean()
  const ids = new Map(categories.map(({ _id, slug }) => [slug, _id.toString()]))
  const missing = PACKAGES.map(({ category }) => category).filter((slug) => !ids.has(slug))
  if (missing.length > 0) {
    throw new Error(`Missing categories: ${[...new Set(missing)].join(', ')}. Run scripts/seed-categories.js first.`)
  }
  return ids
}

// The same manager and key always give the same id, so MongoDB itself refuses a duplicate,
// also after a rename or when two runs overlap.
function getPackageId(manager, key) {
  return createHash('sha256').update(`${manager._id}:${key}`).digest('hex').slice(0, ID_LENGTH)
}

async function findMissing(manager) {
  const planned = PACKAGES.map((entry) => ({ id: getPackageId(manager, entry.key), entry }))
  const existing = await Package.find({ _id: { $in: planned.map(({ id }) => id) } }, '_id').lean()
  const existingIds = new Set(existing.map(({ _id }) => _id.toString()))
  return planned.filter(({ id }) => !existingIds.has(id))
}

// Each photo is copied once, even when several packages show it.
async function copyPhotos(entries) {
  const names = new Set(entries.flatMap(({ photos, menuItems }) => [
    ...photos,
    ...menuItems.flatMap(({ photo }) => photo ?? []),
  ]))
  console.log(`Copying ${names.size} photos to Cloudinary...`)
  const copies = await Promise.all([...names].map(async (name) => {
    return [name, await copyPhoto(`https://images.unsplash.com/${PHOTOS[name]}${PHOTO_OPTIONS}`)]
  }))
  return new Map(copies)
}

// Checked with the same rules as a package from the form.
function toBody({ key, category, photos, menuItems, ...fields }, categoryIds, copies) {
  return createPackageSchema.parse({
    ...fields,
    categoryId: categoryIds.get(category),
    images: photos.map((name) => copies.get(name)),
    menuItems: menuItems.map(({ photo, ...rest }) => ({ ...rest, ...(photo && { image: copies.get(photo) }) })),
  })
}

async function seedPackages(email) {
  await connectDB()
  const [manager, categoryIds] = await Promise.all([findManager(email), findCategoryIds()])
  const missing = await findMissing(manager)
  console.log(`${PACKAGES.length - missing.length} of ${PACKAGES.length} sample packages are already there.`)
  if (missing.length === 0) return

  const copies = await copyPhotos(missing.map(({ entry }) => entry))
  for (const { id, entry } of missing) {
    const { categoryId, ...fields } = toBody(entry, categoryIds, copies)
    await Package.create({ ...fields, _id: id, category: categoryId, manager: manager._id })
    console.log(`${entry.name}: added`)
  }
}

try {
  await seedPackages(process.argv[2])
} catch (error) {
  console.error(error.cause?.message ?? error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
