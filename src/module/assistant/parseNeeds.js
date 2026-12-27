import { readAmounts, toLatinDigits } from './amounts.js'
import { formatFood, parseFood } from './food.js'

export const MAX_GUESTS = 10_000
export const MIN_BUDGET = 100
export const MAX_BUDGET = 999_999_999

const PEOPLE_AFTER = /^\s*\+?\s*(?:\p{L}+\s+)?(?:guests?|people|persons?|pax|heads|jon|joner|lok|loker|manush|mehman|জন|অতিথি|মানুষ|লোক|মেহমান)/iu
const PEOPLE_BEFORE = /(?:guests?|people|অতিথি|মেহমান)\s*(?:count|number)?\s*(?:is|are|:|=|hobe|to)?\s*$/iu
// "Lunch for 40, no beef": a number after "for" with nothing behind it.
const FOR_BEFORE = /\bfor\s+$/iu
const NOTHING_AFTER = /^\s*(?:$|[,.;!?।])/u
const BUDGET_BEFORE = /(?:budget|bajet|বাজেট)[^\d.!?।]{0,20}$/iu
const BUDGET_AFTER = /^[^\d.!?।]{0,12}(?:budget|bajet|বাজেট)/iu
const EACH_AFTER = /^[^\d.!?।]{0,12}(?:per (?:person|head|guest)|each|proti jon|jon ?proti|জনপ্রতি|প্রতি জন)/iu
const EACH_BEFORE = /(?:per (?:person|head|guest)|proti jon|jon ?proti|জনপ্রতি|প্রতি জন)[^\d.!?।]{0,12}$/iu

// The first match wins, so "birthday lunch for my family" is a birthday.
const EVENT_WORDS = [
  ['birthday', /\bbirth ?day\b|\bjonmo ?din|জন্মদিন/iu],
  ['wedding', /\bwedding\b|\bmarriage\b|\breception\b|\bbiye|\bbiya\b|\bholud\b|\bwalima\b|বিয়ে|বিয়ে|বিবাহ|হলুদ|বৌভাত/iu],
  ['corporate', /\bcorporate\b|\boffice\b|\bseminar\b|\bconference\b|\bcompany\b|অফিস|সেমিনার|কর্পোরেট/iu],
  ['outdoor', /\boutdoor\b|\bpicnic\b|\brooftop\b|\bbbq\b|\bbarbecue\b|পিকনিক|বনভোজন/iu],
  ['family', /\bfamily\b|\bpar?ibar|\bporibar|\bdawat\b|\bget[- ]?together\b|পরিবার|পারিবারিক|দাওয়াত|দাওয়াত/iu],
]

function findEventType(text, categories) {
  const named = categories.find(({ name }) => text.toLowerCase().includes(name.toLowerCase()))
  const slug = EVENT_WORDS.find(([, words]) => words.test(text))?.[0]
  return (categories.find((category) => category.slug === slug) ?? named)?.name
}

const isPeople = ({ before, after, hasCurrency, hasUnit }) => (
  !hasCurrency && !hasUnit && (
    PEOPLE_AFTER.test(after)
    || PEOPLE_BEFORE.test(before)
    || (FOR_BEFORE.test(before) && NOTHING_AFTER.test(after) && !BUDGET_BEFORE.test(before))
  )
)

function findBudget(amounts, guests) {
  const money = amounts.filter((amount) => !isPeople(amount)).filter(({ hasCurrency, hasUnit, before, after }) => (
    hasCurrency || hasUnit || BUDGET_BEFORE.test(before) || BUDGET_AFTER.test(after)
  ))
  const isEach = ({ before, after }) => EACH_AFTER.test(after) || EACH_BEFORE.test(before)
  const total = money.find((amount) => !isEach(amount))
  if (total) return total.value
  const each = money.find(isEach)
  return each && guests ? each.value * guests : undefined
}

const inRange = (value, min, max) => (Number.isInteger(value) && value >= min && value <= max ? value : undefined)

function mergeFood(earlier, text) {
  const food = parseFood(text)
  if (Object.keys(food).length === 0) return earlier
  return formatFood({ ...parseFood(earlier ?? ''), ...food })
}

/**
 * What the event needs: the earlier needs, and over them whatever this message says.
 * `readWishes` is false for a question about one package: "Is there beef in it?" is not a wish for beef.
 */
export function parseNeeds(message, earlier, { categories, readWishes }) {
  const text = toLatinDigits(message)
  const amounts = readAmounts(text)
  const guests = inRange(amounts.find(isPeople)?.value, 1, MAX_GUESTS) ?? earlier.guests
  const budget = inRange(findBudget(amounts, guests), MIN_BUDGET, MAX_BUDGET) ?? earlier.budget
  const eventType = (readWishes && findEventType(text, categories)) || earlier.eventType
  const preferences = readWishes ? mergeFood(earlier.preferences, text) : earlier.preferences

  return Object.fromEntries(
    Object.entries({ eventType, guests, budget, preferences }).filter(([, value]) => value),
  )
}
