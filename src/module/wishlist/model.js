import mongoose from 'mongoose'

const { ObjectId } = mongoose.Schema.Types

const wishlistSchema = new mongoose.Schema({
  user: { type: ObjectId, required: true },
  package: { type: ObjectId, required: true },
}, { timestamps: { createdAt: true, updatedAt: false } })

// One row per user and package, so saving twice is still one entry.
wishlistSchema.index({ user: 1, package: 1 }, { unique: true })

export const WishlistItem = mongoose.model('WishlistItem', wishlistSchema)
