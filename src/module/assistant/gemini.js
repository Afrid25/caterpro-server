import { GoogleGenAI } from '@google/genai'
import { z } from 'zod'
import { env } from '../../config/env.js'
import { AppError } from '../../utils/AppError.js'
import { answerSchema } from './prompt.js'

const TIMEOUT_MS = 20_000
const MAX_OUTPUT_TOKENS = 1500

const parsedAnswer = z.object({
  reply: z.string().trim().min(1),
  suggestions: z.array(z.object({ packageId: z.string(), menuIdea: z.array(z.string()) })),
})

const isConfigured = Boolean(env.GEMINI_API_KEY && env.GEMINI_MODEL)
const ai = isConfigured ? new GoogleGenAI({ apiKey: env.GEMINI_API_KEY }) : null

function unavailable(cause) {
  const error = new AppError(503, 'ASSISTANT_UNAVAILABLE', 'The assistant is not available right now. Please try again soon.')
  error.cause = cause
  return error
}

/** Before a message is counted, so a missing key never costs one. */
export function checkAssistantIsOn() {
  if (!ai) throw unavailable(new Error('GEMINI_API_KEY or GEMINI_MODEL is missing'))
}

/** One call to Gemini. Gives `{ reply, suggestions }` as Gemini wrote them: check them before use. */
export async function askGemini(prompt) {
  try {
    const interaction = await ai.interactions.create({
      model: env.GEMINI_MODEL,
      store: false,
      ...prompt,
      response_format: { type: 'text', mime_type: 'application/json', schema: answerSchema },
      generation_config: { max_output_tokens: MAX_OUTPUT_TOKENS, thinking_level: 'low' },
    }, { timeout: TIMEOUT_MS, maxRetries: 0 })
    if (interaction.status !== 'completed') throw new Error(`Gemini stopped with status ${interaction.status}`)
    return parsedAnswer.parse(JSON.parse(interaction.output_text))
  } catch (error) {
    // Only the status and the text. The whole error object can hold the request and the key.
    throw unavailable(new Error(`Gemini: ${error?.status ?? ''} ${error?.message ?? error}`))
  }
}
