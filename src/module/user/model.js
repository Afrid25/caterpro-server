import mongoose from 'mongoose'

export const USER_ROLES = ['customer', 'manager', 'admin']

// BetterAuth creates these records in Next.js and builds the unique email index itself.
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  emailVerified: { type: Boolean, default: false },
  image: String,
  role: { type: String, enum: USER_ROLES, default: 'customer' },
  isActive: { type: Boolean, default: true },
  phone: String,
  address: String,
}, { timestamps: true, autoIndex: false, autoCreate: false })

// The third value is the collection name that BetterAuth uses.
export const User = mongoose.model('User', userSchema, 'user')
