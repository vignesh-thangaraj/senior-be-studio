import { checkSize, empty, include, type Visit } from './report.ts'

export async function report(rows: number, visit: Visit = () => {}) {
  checkSize(rows)
  const result = empty()
  for (let i = 0; i < rows; i++) {
    include(result, i)
    visit(i + 1)
  }
  return result
}
