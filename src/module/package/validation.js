import { z } from 'zod'
import { hasAnyField, idField, imageField, searchField, textField } from '../../utils/fields.js'
import { paginationFields } from '../../utils/pagination.js'
import { FOOD_CATEGORIES } from './model.js'
import { SORTS } from './queries.js'

const MAX_PRICE = 100_000
const MAX_GUESTS = 10_000
const MAX_IMAGES = 5
const MAX_MENU_ITEMS = 40

function wholeNumber(label, max) {
  return z
    .number(`Enter the ${label} as a number.`)
    .int(`Enter the ${label} as a whole number.`)
    .min(1, `The ${label} must be at least 1.`)
    .max(max, `The ${label} can be at most ${max.toLocaleString('en-US')}.`)
}

const menuItemSchema = z.strictObject({
  name: textField('name of the item', 2, 60),
  description: textField('description of the item', 3, 160),
  foodCategory: z.enum(FOOD_CATEGORIES, 'Choose a food category.'),
  image: imageField.optional(),
})

const packageFields = {
  name: textField('package name', 3, 80),
  shortDescription: textField('short description', 10, 140),
  description: textField('description', 30, 3000),
  categoryId: z.string('Choose a category.').pipe(idField),
  images: z
    .array(imageField, 'Add at least one photo.')
    .min(1, 'Add at least one photo.')
    .max(MAX_IMAGES, `Use at most ${MAX_IMAGES} photos.`),
  pricePerPerson: wholeNumber('price per person', MAX_PRICE),
  minGuests: wholeNumber('minimum guests', MAX_GUESTS),
  menuItems: z
    .array(menuItemSchema, 'Add at least one menu item.')
    .min(1, 'Add at least one menu item.')
    .max(MAX_MENU_ITEMS, `Use at most ${MAX_MENU_ITEMS} menu items.`),
  additionalInfo: z.string().trim().max(1000, 'Use at most 1000 characters.'),
  isAvailable: z.boolean('Choose available or not available.'),
}

export const createPackageSchema = z.strictObject({
  ...packageFields,
  additionalInfo: packageFields.additionalInfo.default(''),
  isAvailable: packageFields.isAvailable.default(true),
})

export const updatePackageSchema = z
  .strictObject(packageFields)
  .partial()
  .refine(hasAnyField, 'Change at least one field.')

export const packageParamsSchema = z.object({ id: idField })

const priceLimit = z.coerce
  .number('Enter the price as a number.')
  .int('Enter the price as a whole number.')
  .min(0, 'The price cannot be below 0.')
  .max(MAX_PRICE, `The price can be at most ${MAX_PRICE.toLocaleString('en-US')}.`)

const listFields = {
  search: searchField,
  category: z.string().trim().max(60).optional(),
  minPrice: priceLimit.optional(),
  maxPrice: priceLimit.optional(),
  sort: z.enum(Object.keys(SORTS)).default('newest'),
  ...paginationFields,
}

function hasPriceOrder({ minPrice, maxPrice }) {
  return minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice
}

const PRICE_ORDER_ERROR = { path: ['maxPrice'], message: 'The highest price is below the lowest price.' }

export const listPackagesSchema = z.strictObject(listFields).refine(hasPriceOrder, PRICE_ORDER_ERROR)

export const allPackagesSchema = z
  .strictObject({
    ...listFields,
    managerId: idField.optional(),
    visibility: z.enum(['public', 'hidden', 'archived']).optional(),
  })
  .refine(hasPriceOrder, PRICE_ORDER_ERROR)

export const visibilitySchema = z.strictObject({ isHidden: z.boolean('Choose hidden or visible.') })

export const myPackagesSchema = z.strictObject({ search: searchField, ...paginationFields })
