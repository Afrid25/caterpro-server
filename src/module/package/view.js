import { countBookingsByPackage } from '../booking/packageBookings.js'
import { Category } from '../category/model.js'
import { ManagerProfile } from '../manager/model.js'

function toCard(item, category) {
  return {
    id: item._id.toString(),
    name: item.name,
    shortDescription: item.shortDescription,
    image: item.images[0],
    category: category && { id: category._id.toString(), name: category.name },
    pricePerPerson: item.pricePerPerson,
    minGuests: item.minGuests,
    isAvailable: item.isAvailable,
  }
}

function toMenuItem({ _id, name, description, foodCategory, image }) {
  return { id: _id.toString(), name, description, foodCategory, image: image ?? null }
}

// The business only. The email of the manager's account stays private.
function toBusiness(profile) {
  return profile && {
    businessName: profile.businessName,
    description: profile.description ?? '',
    contactNumber: profile.contactNumber,
    address: profile.address ?? '',
    image: profile.image ?? null,
  }
}

function toPackage(item, { category, profile }) {
  return {
    ...toCard(item, category),
    description: item.description,
    images: item.images,
    menuItems: item.menuItems.map(toMenuItem),
    additionalInfo: item.additionalInfo ?? '',
    manager: toBusiness(profile),
  }
}

function byId(rows, key) {
  return new Map(rows.map((row) => [row[key].toString(), row]))
}

async function findCategories(packages) {
  return byId(await Category.find({ _id: { $in: packages.map((item) => item.category) } }, 'name').lean(), '_id')
}

async function findProfiles(packages) {
  return byId(await ManagerProfile.find({ user: { $in: packages.map((item) => item.manager) } }).lean(), 'user')
}

export async function toCards(packages) {
  const categories = await findCategories(packages)
  return packages.map((item) => toCard(item, categories.get(item.category.toString()) ?? null))
}

export async function toPackages(packages) {
  const [categories, profiles] = await Promise.all([findCategories(packages), findProfiles(packages)])
  return packages.map((item) => toPackage(item, {
    category: categories.get(item.category.toString()) ?? null,
    profile: profiles.get(item.manager.toString()) ?? null,
  }))
}

/** Private fields too. Only for the owner and admins. */
export async function toManagedPackages(packages) {
  const [views, bookingCounts] = await Promise.all([
    toPackages(packages),
    countBookingsByPackage(packages.map((item) => item._id)),
  ])
  return packages.map((item, index) => ({
    ...views[index],
    isHidden: item.isHidden,
    isArchived: item.isArchived,
    bookingCount: bookingCounts.get(item._id.toString()) ?? 0,
    managerId: item.manager.toString(),
    createdAt: item.createdAt,
  }))
}
