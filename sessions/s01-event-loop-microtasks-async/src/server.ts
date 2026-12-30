import { createServer } from 'node:http'
import { randomUUID } from 'node:crypto'
import { report } from './select.ts'

type Hooks = { start?: (id: string) => void }

export function api(rows: number, hooks: Hooks = {}) {
  return createServer(async (req, res) => {
    const requestId = randomUUID()
    res.setHeader('x-request-id', requestId)
    res.setHeader('content-type', 'application/json')
    function problem(status: number, title: string) {
      res.writeHead(status, { 'content-type': 'application/problem+json' })
      res.end(JSON.stringify({ type: 'about:blank', title, status, requestId }))
    }
    if (req.method !== 'GET') {
      res.setHeader('allow', 'GET')
      return problem(405, 'Method Not Allowed')
    }
    if (req.url === '/health') return res.end('{"ok":true}')
    if (req.url !== '/report') return problem(404, 'Not Found')
    try {
      hooks.start?.(requestId)
      const summary = await report(rows)
      res.end(JSON.stringify(summary))
    } catch {
      problem(500, 'Internal Server Error')
    }
  })
}
