import { readAmounts, toLatinDigits } from './amounts.js'

const MAX_REPLY_LENGTH = 1000
const MIN_CHECKED_NUMBER = 100
const PERCENT = /\d\s*(?:%|percent|শতাংশ|পার্সেন্ট)/i
const CURRENCY = String.raw`(?:bdt|tk|taka|টাকা)`
// "One taka" has no digit to compare, so an amount in words is never accepted.
const AMOUNT_IN_WORDS = new RegExp(
  String.raw`(?:^|[^\p{L}])(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|lakh|ek|dui|tin|char|pach|panch|dosh|sho|shoto|hajar|hazar|এক|দুই|তিন|চার|পাঁচ|দশ|শত|শো|হাজার|লাখ|লক্ষ)\s+${CURRENCY}(?![\p{L}])`,
  'iu',
)
const DIGIT_AND_UNIT = /\d(?:[\d,.]*)\s*(?:thousand|ha[jz]ar|lakh|হাজার|লাখ|লক্ষ)\s+/giu
const BUDGET_WORD = /budget|bajet|বাজেট/i

function amountsOf({ pricePerPerson, minGuests, totalForGuests, totalForMinimum, missingFromBudget, maxGuestsInBudget }) {
  return [pricePerPerson, minGuests, totalForGuests, totalForMinimum, missingFromBudget, maxGuestsInBudget]
}

function isSentenceTrue(sentence, { facts, needs }) {
  if (PERCENT.test(sentence)) return false
  if (AMOUNT_IN_WORDS.test(sentence.replace(DIGIT_AND_UNIT, '1 '))) return false

  // A sentence that names packages may only use the numbers of those packages.
  const named = facts.filter(({ name }) => sentence.toLowerCase().includes(name.toLowerCase()))
  const allowed = new Set([...(named.length > 0 ? named : facts).flatMap(amountsOf), needs.guests])
  // The budget came from the person. It must not come back as a price.
  if (BUDGET_WORD.test(sentence)) allowed.add(needs.budget)

  return readAmounts(sentence)
    .filter(({ value, hasCurrency }) => hasCurrency || value >= MIN_CHECKED_NUMBER)
    .every(({ value }) => allowed.has(value))
}

/** False when a reply has any amount that the server did not send. */
export function hasOnlyRealAmounts(reply, context) {
  // A dot ends a sentence only before a space, and not after "Tk.".
  const sentences = toLatinDigits(reply).split(/(?<!\btk)[.!?](?=\s|$)|[।\n]/i)
  return sentences.every((sentence) => isSentenceTrue(sentence, context))
}

/** Only packages that were sent, and only dishes that are on their menu. */
export function keepRealSuggestions(suggestions, packages) {
  return packages.flatMap((item) => {
    const chosen = suggestions.find(({ packageId }) => packageId === item._id.toString())
    if (!chosen) return []
    const dishes = item.menuItems.map(({ name }) => name)
    return [{ item, menuIdea: dishes.filter((dish) => chosen.menuIdea.includes(dish)) }]
  })
}

/** Plain text with a limit, because the client sends the reply back as history. */
export function shorten(reply) {
  return reply.length <= MAX_REPLY_LENGTH ? reply : `${reply.slice(0, MAX_REPLY_LENGTH - 1)}…`
}
