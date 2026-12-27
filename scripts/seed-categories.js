// Usage: node scripts/seed-categories.js
// Adds the five event categories that are missing. Existing ones are never changed.
import mongoose from 'mongoose'
import { connectDB } from '../src/config/db.js'
import { Category } from '../src/module/category/model.js'
import { uploadImage } from '../src/utils/uploadImage.js'

const DOWNLOAD_TIMEOUT_MS = 20_000

// All photos are CC0: free to use, credit not required.
const CATEGORIES = [
  {
    name: 'Wedding',
    slug: 'wedding',
    description: 'Full meals for wedding and reception guests.',
    // freestocks.org, https://www.flickr.com/photos/135396164@N05/28922718921
    photo: 'https://live.staticflickr.com/7645/28922718921_5a3e5cd62f_b.jpg',
  },
  {
    name: 'Corporate',
    slug: 'corporate',
    description: 'Lunches and buffets for meetings, conferences and office events.',
    // Open Grid Scheduler, https://www.flickr.com/photos/29155878@N03/27178576928
    photo: 'https://live.staticflickr.com/797/27178576928_1aa9b6219d_b.jpg',
  },
  {
    name: 'Birthday',
    slug: 'birthday',
    description: 'Food and sweets for birthday parties of every age.',
    // rawpixel, https://www.rawpixel.com/image/5913331/image-public-domain-celebration-birthday
    photo: 'https://images.rawpixel.com/editor_1024/cHJpdmF0ZS9zdGF0aWMvaW1hZ2Uvd2Vic2l0ZS8yMDIyLTA0L2xyL3B4MTA5ODY1OC1pbWFnZS1rd3Z3OGdxNC5qcGc.jpg',
  },
  {
    name: 'Outdoor',
    slug: 'outdoor',
    description: 'Grills and picnic food for gardens, rooftops and open fields.',
    // Creative Vix, https://stocksnap.io/photo/barbecue-bbq-07Z2HAJFID
    photo: 'https://cdn.stocksnap.io/img-thumbs/960w/07Z2HAJFID.jpg',
  },
  {
    name: 'Family',
    slug: 'family',
    description: 'Shared meals for family gatherings at home.',
    // rawpixel, https://www.rawpixel.com/image/5940627/vegan-curry-lunch-tokyo-japan
    photo: 'https://images.rawpixel.com/editor_1024/czNmcy1wcml2YXRlL3Jhd3BpeGVsX2ltYWdlcy93ZWJzaXRlX2NvbnRlbnQvbHIvc2sxMDMyOS1pbWFnZS1rd3lud2h0dy5qcGc.jpg',
  },
]

async function copyPhoto(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) })
  if (!response.ok) throw new Error(`The photo ${url} answered ${response.status}.`)
  return uploadImage(Buffer.from(await response.arrayBuffer()))
}

// The slug survives a rename, so a category that an admin renamed is not added again.
async function addIfMissing({ photo, ...category }) {
  if (await Category.exists({ slug: category.slug })) return `${category.name}: already there`

  await Category.create({ ...category, image: await copyPhoto(photo) })
  return `${category.name}: added`
}

async function seedCategories() {
  await connectDB()
  // The unique indexes must exist before the first insert.
  await Category.init()

  const results = await Promise.allSettled(CATEGORIES.map(addIfMissing))
  results.forEach(({ value, reason }, index) => {
    console.log(value ?? `${CATEGORIES[index].name}: failed, ${reason.cause?.message ?? reason.message}`)
  })
  if (results.some(({ status }) => status === 'rejected')) {
    throw new Error('Some categories were not added. Run this again.')
  }
}

try {
  await seedCategories()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
