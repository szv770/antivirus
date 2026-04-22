/** Pads a name fragment to exactly 2 chars and title-cases it. */
function padNamePart(name: string): string {
  const clean = name.trim().replace(/\s+/g, '')
  const two = clean.slice(0, 2).padEnd(2, 'x')
  return two.charAt(0).toUpperCase() + two.charAt(1).toLowerCase()
}

/** Returns a 4-char base code: first 2 of firstName + first 2 of lastName. */
export function buildBaseCode(firstName: string, lastName: string): string {
  return padNamePart(firstName) + padNamePart(lastName)
}

/** Finds a code not in `takenCodes`, appending a numeric suffix if needed. */
export function resolveUniqueCode(base: string, takenCodes: Set<string>): string {
  if (!takenCodes.has(base)) return base
  let n = 2
  while (takenCodes.has(`${base}${n}`)) n++
  return `${base}${n}`
}
