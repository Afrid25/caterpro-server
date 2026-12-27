// What people write, and what to look for in a menu. A menu is written in English.
const FOODS = [
  { name: 'biryani', said: /\bbir[iy]+ani\b|\bkacchi\b|বিরিয়ানি|বিরিয়ানি|কাচ্চি/giu, menu: 'biryani|kacchi' },
  { name: 'tehari', said: /\bteh?ari\b|তেহারি/giu, menu: 'tehari' },
  { name: 'polao', said: /\b(?:polao|pulao|polau)\b|পোলাও/giu, menu: 'polao' },
  { name: 'beef', said: /\b(?:beef|goru|gorur)\b|গরু/giu, menu: 'beef' },
  { name: 'mutton', said: /\b(?:mutton|khasi|khashi|khasir)\b|খাসি|মাটন/giu, menu: 'mutton' },
  { name: 'chicken', said: /\b(?:chicken|murgi|murgir|morog)\b|মুরগি|চিকেন/giu, menu: 'chicken|morog' },
  { name: 'fish', said: /\b(?:fish|mach|machh|macher)\b|মাছ/giu, menu: 'fish|rui|ilish|hilsa' },
  { name: 'prawn', said: /\b(?:prawns?|shrimps?|chingri)\b|চিংড়ি|চিংড়ি/giu, menu: 'prawn|shrimp' },
  { name: 'egg', said: /\b(?:eggs?|dim)\b|ডিম/giu, menu: '\\begg' },
  { name: 'kabab', said: /\bk[ae]bab?s?\b|কাবাব/giu, menu: 'kabab|kebab' },
  { name: 'barbecue', said: /\b(?:bbq|barbecue|grill(?:ed)?)\b|বারবিকিউ/giu, menu: 'bbq|barbecue|grilled|tandoori|tikka|sheek' },
  { name: 'cake', said: /\bcake\b|কেক/giu, menu: 'cake' },
  { name: 'borhani', said: /\bborhani\b|বোরহানি/giu, menu: 'borhani' },
  {
    name: 'vegetarian',
    said: /\b(?:vegetarian|vegan|veg|veggie|niramish)\b|নিরামিষ/giu,
    lacks: 'chicken|beef|mutton|fish|prawn|shrimp|kabab|kebab|roast|tehari|kacchi|morog|rezala|meat|egg\\b',
  },
]

const NO_BEFORE = /(?:\b(?:no|not|without|avoid|except|allergic|allergy|don'?t|never)\b)[^,.;!?।]*$/iu
const NO_AFTER = /^\p{L}*[\s-]*(?:ch+ara|bad(?:e)?\b|free\b|allerg|khai na|khabo na|khabe na|chai na|ছাড়া|ছাড়া|বাদ|খাই না|খাব না|চাই না)/iu
const LOOK_BACK = 40

function isRefused(text, start, end) {
  const before = text.slice(Math.max(0, start - LOOK_BACK), start).split(/\b(?:but|kintu)\b|কিন্তু/iu).at(-1)
  return NO_BEFORE.test(before) || NO_AFTER.test(text.slice(end))
}

/** Known foods in a text, as `{ beef: true, prawn: false }`. False means the person does not want it. */
export function parseFood(text) {
  return Object.fromEntries(FOODS.flatMap(({ name, said }) => {
    const found = [...text.matchAll(said)]
    if (found.length === 0) return []
    return [[name, !found.some(({ 0: word, index }) => isRefused(text, index, index + word.length))]]
  }))
}

/** `parseFood` reads this text back to the same foods. */
export function formatFood(food) {
  return Object.entries(food).map(([name, isWanted]) => (isWanted ? name : `no ${name}`)).join(', ')
}

function toRule([name, isWanted]) {
  const { menu, lacks } = FOODS.find((food) => food.name === name)
  // "Vegetarian" is the only one that means a menu without something. "Not vegetarian" asks for nothing.
  if (lacks) return isWanted ? { pattern: lacks, isWanted: false } : null
  return { pattern: menu, isWanted }
}

const toRules = (preferences) => Object.entries(parseFood(preferences)).map(toRule).filter(Boolean)

/** The preferences as a MongoDB filter on the menu. Unknown words are not a filter. */
export function foodFilter(preferences) {
  const conditions = toRules(preferences).map(({ pattern, isWanted }) => {
    const text = { $regex: pattern, $options: 'i' }
    const dish = { $elemMatch: { $or: [{ name: text }, { description: text }] } }
    return { menuItems: isWanted ? dish : { $not: dish } }
  })
  return conditions.length > 0 ? { $and: conditions } : null
}

/** The same rule as `foodFilter`, for one package that is already loaded. */
export function matchesFood({ menuItems }, preferences) {
  return toRules(preferences).every(({ pattern, isWanted }) => {
    const text = new RegExp(pattern, 'i')
    return menuItems.some(({ name, description }) => text.test(name) || text.test(description ?? '')) === isWanted
  })
}
