import { Package } from '../package/model.js'
import { publicPackageFilter, SORTS } from '../package/queries.js'
import { foodFilter, matchesFood } from './food.js'

const MAX_MATCHES = 6
const MAX_CLOSEST = 3
const MAX_MENTIONED = 3

// What to give up when nothing fits, the smallest change first. A refused food goes late.
const GIVE_UP = [
  ['budget'],
  ['guests'],
  ['budget', 'guests'],
  ['food'],
  ['budget', 'food'],
  ['guests', 'food'],
  ['budget', 'guests', 'food'],
  ['category'],
  ['category', 'budget'],
  ['category', 'budget', 'guests', 'food'],
]

/** Packages that anyone can see and book right now. */
export async function bookableFilter() {
  return { ...await publicPackageFilter(), isAvailable: true }
}

function budgetFilter({ guests, budget }) {
  if (guests) return { pricePerPerson: { $lte: Math.floor(budget / guests) } }
  // Without a guest count, the smallest possible booking has to fit.
  return { $expr: { $lte: [{ $multiply: ['$pricePerPerson', '$minGuests'] }, budget] } }
}

function toConditions(needs, categories) {
  const category = categories.find(({ name }) => name.toLowerCase() === needs.eventType?.toLowerCase())
  return Object.fromEntries(Object.entries({
    category: category && { category: category._id },
    guests: needs.guests && { minGuests: { $lte: needs.guests } },
    budget: needs.budget && budgetFilter(needs),
    food: needs.preferences && foodFilter(needs.preferences),
  }).filter(([, condition]) => condition))
}

function findBy(base, conditions, sort, limit) {
  return Package.find({ $and: [base, ...Object.values(conditions)] }).sort(sort).limit(limit).lean()
}

/** Real packages for the needs. When none fits, the closest ones, with `isFit: false`. */
export async function findMatches(base, needs, categories) {
  const conditions = toConditions(needs, categories)
  // With a budget, the most generous menu inside it comes first.
  const matches = await findBy(base, conditions, needs.budget ? SORTS.price_desc : SORTS.price_asc, MAX_MATCHES)
  if (matches.length > 0) return { packages: matches, isFit: true }

  for (const names of GIVE_UP.filter((group) => group.every((name) => name in conditions))) {
    const rest = Object.fromEntries(Object.entries(conditions).filter(([name]) => !names.includes(name)))
    const closest = await findBy(base, rest, SORTS.price_asc, MAX_CLOSEST)
    if (closest.length > 0) return { packages: closest, isFit: false }
  }
  return { packages: [], isFit: false }
}

// "kids party" is enough for "Happy Birthday Kids Party". One word is not.
function isMentioned(name, text) {
  const words = name.toLowerCase().split(/\s+/)
  return words.slice(1).some((word, index) => text.includes(`${words[index]} ${word}`))
}

/** True when a text has the full name of a package, so it asks about that one. */
export function hasFullName(packages, text) {
  return packages.some(({ name }) => text.toLowerCase().includes(name.toLowerCase()))
}

/** Packages that a text names. */
export async function findMentioned(base, text) {
  const lowerText = text.toLowerCase()
  const names = await Package.find(base, 'name').lean()
  const ids = names.filter(({ name }) => isMentioned(name, lowerText)).map(({ _id }) => _id)
  return ids.length > 0 ? Package.find({ ...base, _id: { $in: ids } }).limit(MAX_MENTIONED).lean() : []
}

/** Everything a card says about one package for these needs. Worked out here, from database values only. */
export function compareWithNeeds(item, { guests, budget, preferences = '' }) {
  const { pricePerPerson, minGuests } = item
  const isUnderMinimum = guests !== undefined && guests < minGuests
  const payable = pricePerPerson * Math.max(guests ?? 0, minGuests)
  const isOverBudget = budget !== undefined && payable > budget
  const guestsInBudget = isOverBudget ? Math.floor(budget / pricePerPerson) : 0
  return {
    // Below the minimum there is nothing to book, so there is no total either.
    total: guests && !isUnderMinimum ? pricePerPerson * guests : null,
    isOverBudget,
    isUnderMinimum,
    isOffPreference: !matchesFood(item, preferences),
    maxGuestsInBudget: guestsInBudget >= minGuests ? guestsInBudget : null,
  }
}
