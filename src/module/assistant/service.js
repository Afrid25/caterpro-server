import { Category } from '../category/model.js'
import { toCards } from '../package/view.js'
import { hasOnlyRealAmounts, keepRealSuggestions, shorten } from './checkReply.js'
import { bookableFilter, compareWithNeeds, findMatches, findMentioned, hasFullName } from './findPackages.js'
import { askGemini, checkAssistantIsOn } from './gemini.js'
import { parseNeeds } from './parseNeeds.js'
import { getPlainReply } from './plainReply.js'
import { buildPrompt } from './prompt.js'
import { giveMessageBack, takeMessage } from './usage.js'

const MAX_PACKAGES = 6
const MAX_SUGGESTIONS = 3

function uniqueById(packages) {
  return [...new Map(packages.map((item) => [item._id.toString(), item])).values()]
}

// "What is on its menu?" has no name in it. The last answer has.
async function findNamed(base, message, history) {
  const named = await findMentioned(base, message)
  if (named.length > 0) return named
  const lastAnswer = history.findLast(({ from }) => from === 'assistant')
  return lastAnswer ? findMentioned(base, lastAnswer.text) : []
}

/** The needs and the real packages for one message. Nothing here comes from the AI. */
async function findOptions({ message, needs: earlier, history }) {
  const [base, categories] = await Promise.all([bookableFilter(), Category.find({}, 'name slug').lean()])
  const named = await findNamed(base, message, history)
  const needs = parseNeeds(message, earlier, { categories, readWishes: !hasFullName(named, message) })
  const { packages, isFit } = await findMatches(base, needs, categories)
  const hasNewNeeds = JSON.stringify(needs) !== JSON.stringify(parseNeeds('', earlier, { categories, readWishes: true }))
  return {
    needs,
    isFit,
    hasNewNeeds,
    matches: packages,
    // New needs: the old packages may not fit any more, so the matches come first.
    packages: uniqueById(hasNewNeeds ? [...packages, ...named] : [...named, ...packages]).slice(0, MAX_PACKAGES),
  }
}

/** What Gemini may know about a package. No caterer, phone or address. */
function toFact(item, card, needs) {
  const { total, isOverBudget, isUnderMinimum, isOffPreference, maxGuestsInBudget } = compareWithNeeds(item, needs)
  const totalForMinimum = item.pricePerPerson * item.minGuests
  return {
    id: card.id,
    name: card.name,
    category: card.category?.name,
    pricePerPerson: item.pricePerPerson,
    minGuests: item.minGuests,
    totalForMinimum,
    menu: item.menuItems.map(({ name }) => name),
    ...(total && { totalForGuests: total }),
    ...(isUnderMinimum && { needsMoreGuests: true }),
    ...(isOffPreference && { doesNotMatchFoodPreference: true }),
    ...(isOverBudget && { isOverBudget, missingFromBudget: (total ?? totalForMinimum) - needs.budget }),
    ...(maxGuestsInBudget && { maxGuestsInBudget }),
  }
}

async function createAnswer(user, request) {
  const { message, history } = request
  const { needs, isFit, hasNewNeeds, matches, packages } = await findOptions(request)
  const cards = await toCards(packages)
  const facts = packages.map((item, index) => toFact(item, cards[index], needs))

  const answer = await askGemini(buildPrompt({ message, history, needs, isFit, facts, accountName: user.name }))

  const chosen = keepRealSuggestions(answer.suggestions, packages)
  // New needs always get packages, also when Gemini names none.
  const shown = chosen.length === 0 && hasNewNeeds ? matches.map((item) => ({ item, menuIdea: [] })) : chosen
  const cardOf = new Map(cards.map((card) => [card.id, card]))
  const plainReply = () => getPlainReply(message, {
    hasNeeds: Object.keys(needs).length > 0,
    isFit,
    hasPackages: packages.length > 0,
  })

  return {
    reply: hasOnlyRealAmounts(answer.reply, { facts, needs }) ? shorten(answer.reply) : plainReply(),
    needs,
    // Every number on a card comes from the database.
    suggestions: shown.slice(0, MAX_SUGGESTIONS).map(({ item, menuIdea }) => ({
      package: cardOf.get(item._id.toString()),
      ...compareWithNeeds(item, needs),
      menuIdea,
    })),
  }
}

export async function answerMessage(user, request) {
  checkAssistantIsOn()
  const { date, usage } = await takeMessage(user._id)
  try {
    return { ...await createAnswer(user, request), usage }
  } catch (error) {
    await giveMessageBack(user._id, date)
    throw error
  }
}
