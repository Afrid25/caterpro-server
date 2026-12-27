import mongoose from 'mongoose'

// Strength 2 ignores upper and lower case, so "wedding" equals "Wedding".
export const NAME_COLLATION = { locale: 'en', strength: 2 }

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  slug: { type: String, required: true, unique: true },
  description: { type: String, required: true },
  image: { type: String, required: true },
}, { timestamps: true })

categorySchema.index({ name: 1 }, { unique: true, collation: NAME_COLLATION })

export const Category = mongoose.model('Category', categorySchema)
