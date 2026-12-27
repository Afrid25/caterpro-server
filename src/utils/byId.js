/** A Map from the id in `row[key]`, as text, to the row. */
export function byId(rows, key = '_id') {
  return new Map(rows.map((row) => [row[key].toString(), row]))
}
