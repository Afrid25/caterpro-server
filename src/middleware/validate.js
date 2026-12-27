import { AppError } from '../utils/AppError.js'

function toFieldEntries(issue) {
  // An unknown field is reported on its parent, so name each one here.
  const paths = issue.code === 'unrecognized_keys'
    ? issue.keys.map((key) => [...issue.path, key])
    : [issue.path]

  return paths.map((path) => [path.join('.') || 'form', issue.message])
}

function toFields(issues) {
  // Reversed, so the first message of a field wins.
  return Object.fromEntries(issues.flatMap(toFieldEntries).reverse())
}

// Clean values go to req.valid. In Express 5 req.query is read-only.
export function validate(schemas) {
  return (req, res, next) => {
    const results = Object.entries(schemas).map(([part, schema]) => ({
      part,
      result: schema.safeParse(req[part] ?? {}),
    }))

    // Every URL parameter in this API is an ID.
    if (results.some(({ part, result }) => part === 'params' && !result.success)) {
      throw new AppError(400, 'INVALID_ID', 'This link or ID is not valid.')
    }

    const issues = results.flatMap(({ result }) => result.error?.issues ?? [])

    if (issues.length > 0) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Please check the highlighted fields.', toFields(issues))
    }

    req.valid = Object.fromEntries(results.map(({ part, result }) => [part, result.data]))
    next()
  }
}
