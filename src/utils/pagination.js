import { z } from 'zod'

const DEFAULT_LIMIT = 12
const MAX_LIMIT = 50

// Spread into the query schema of every paged list.
export const paginationFields = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
}

export function getSkip({ page, limit }) {
  return (page - 1) * limit
}

export function buildMeta({ page, limit }, total) {
  return { page, limit, total, totalPages: Math.ceil(total / limit) }
}
