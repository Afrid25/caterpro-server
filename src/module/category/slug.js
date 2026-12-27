import { Category } from './model.js'

/** "Office Lunch!" gives "office-lunch". Letters of every language stay, with their vowel signs. */
function toSlug(name) {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '')
}

/** A renamed category keeps its old slug, so a new category may need "wedding-2". */
export async function createSlug(name) {
  const base = toSlug(name)
  const used = new Set(await Category.distinct('slug'))
  if (!used.has(base)) return base

  // One more number than there are slugs, so at least one is free.
  const numbers = Array.from({ length: used.size + 1 }, (_, index) => index + 2)
  return `${base}-${numbers.find((number) => !used.has(`${base}-${number}`))}`
}
