import { Category } from '../category/model.js'
import { toCards } from '../package/view.js'
import { bookableFilter, compareWithNeeds, findMatches, findMentioned, hasFullName } from './findPackages.js'
import { parseNeeds } from './parseNeeds.js'
import { getPlainReply } from './plainReply.js'
import { giveMessageBack, takeMessage } from './usage.js'

const MAX_SUGGESTIONS = 3

/** The needs and the real packages for one message. Nothing here comes from the AI. */
async function findOptions({ message, needs: earlier }) {
  const [base, categories] = await Promise.all([bookableFilter(), Category.find({}, 'name slug').lean()])
  const mentioned = await findMentioned(base, message)
  const needs = parseNeeds(message, earlier, { categories, readWishes: !hasFullName(mentioned, message) })
  const { packages, isFit } = await findMatches(base, needs, categories)
  return { needs, isFit, packages, mentioned }
}

/** Cards from the database. */
async function toSuggestions(packages, needs) {
  const cards = await toCards(packages)
  return packages.map((item, index) => ({ package: cards[index], ...compareWithNeeds(item, needs), menuIdea: [] }))
}

async function createAnswer(request) {
  const { needs, isFit, packages, mentioned } = await findOptions(request)
  const hasNeeds = Object.keys(needs).length > 0
  const chosen = mentioned.length > 0 ? mentioned : packages.slice(0, hasNeeds ? MAX_SUGGESTIONS : 0)
  return {
    reply: getPlainReply(request.message, { hasNeeds, isFit, hasPackages: packages.length > 0 }),
    needs,
    suggestions: await toSuggestions(chosen, needs),
  }
}

export async function answerMessage(user, request) {
  const { date, usage } = await takeMessage(user._id)
  try {
    return { ...await createAnswer(request), usage }
  } catch (error) {
    await giveMessageBack(user._id, date)
    throw error
  }
}
