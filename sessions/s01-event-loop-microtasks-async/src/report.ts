// Each synthetic revision has one of four statuses. No writes or job creation.
export const states = ['pending', 'approved', 'rejected', 'revision_requested'] as const
export type Summary = Record<typeof states[number], number> & { score: number }
export type Visit = (processed: number) => void

export function empty(): Summary {
  return { pending: 0, approved: 0, rejected: 0, revision_requested: 0, score: 0 }
}

export function checkSize(rows: number) {
  if (!Number.isSafeInteger(rows) || rows < 0 || rows > 50_000)
    throw new RangeError('Expected 0 to 50000 revisions')
}

export function include(out: Summary, index: number) {
  out[states[index % states.length]]++
  // A repeatable stand-in for evaluating thousands of test-coverage rules.
  let weight = index + 1
  for (let rule = 1; rule <= 4096; rule++)
    weight = (Math.imul(weight, 31) + rule) >>> 0
  out.score = (out.score + weight) >>> 0
}
