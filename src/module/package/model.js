import mongoose from 'mongoose'

export const FOOD_CATEGORIES = ['Starter', 'Main', 'Side', 'Dessert', 'Drink']

const menuItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  foodCategory: { type: String, enum: FOOD_CATEGORIES, required: true },
  image: String,
})

const packageSchema = new mongoose.Schema({
  manager: { type: mongoose.Schema.Types.ObjectId, required: true },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
  name: { type: String, required: true },
  shortDescription: { type: String, required: true },
  description: { type: String, required: true },
  images: { type: [String], required: true },
  pricePerPerson: { type: Number, required: true },
  minGuests: { type: Number, required: true },
  menuItems: { type: [menuItemSchema], required: true },
  additionalInfo: { type: String, default: '' },
  // Set by the manager.
  isAvailable: { type: Boolean, default: true },
  // Set by an admin.
  isHidden: { type: Boolean, default: false },
  // Set instead of deleting, when bookings use the package.
  isArchived: { type: Boolean, default: false },
}, { timestamps: true })

// `_id` is the last sort key of every list, so it closes the indexes that a sort uses.
packageSchema.index({ manager: 1, isArchived: 1 })
packageSchema.index({ category: 1, pricePerPerson: 1, _id: 1 })
packageSchema.index({ pricePerPerson: 1, _id: 1 })
packageSchema.index({ createdAt: -1, _id: -1 })

export const Package = mongoose.model('Package', packageSchema)
