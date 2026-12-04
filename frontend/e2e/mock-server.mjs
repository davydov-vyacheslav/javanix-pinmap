// A small in-memory stand-in for the pin-map API, plus a static server for a built bundle. The harness drives the real
// UI against it, so signed-in screens can be tried without a login. Geo search, /info and the tiles are the real ones: they
// are proxied to a running cluster (default: the portal's k3d through host.docker.internal).
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

const PALETTE = ['red', 'orange', 'amber', 'green', 'teal', 'blue', 'violet', 'pink']
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
}

export const IDS = {
  orange: '11111111-1111-4111-8111-111111111111',
  amber: '22222222-2222-4222-8222-222222222222',
  empty: '33333333-3333-4333-8333-333333333333',
  long: '44444444-4444-4444-8444-444444444444',
}

const pin = (projectId, id, name, country, lat, lon) => ({
  id,
  projectId,
  place: { name, countryCode: country, lat, lon },
  createdAt: new Date().toISOString(),
})
const link = (projectId, id, a, b, transport) => ({
  id,
  projectId,
  pinAId: a,
  pinBId: b,
  transport,
  createdAt: new Date().toISOString(),
})
const now = () => new Date().toISOString()

function seed() {
  const projects = new Map()
  const add = (id, name, color, pins, connections) =>
    projects.set(id, {
      project: {
        id,
        name,
        color,
        description: null,
        role: 'OWNER',
        shared: false,
        clonedFromId: null,
        createdAt: now(),
        updatedAt: now(),
      },
      share: null,
      pins,
      connections,
    })
  const o = IDS.orange
  const spain = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6'].map(
    (k, i) => `${k}${k}${k}${k}${k}${k}${k}${k}-0000-4000-8000-00000000000${i}`,
  )
  add(
    o,
    'Trip',
    'orange',
    [
      pin(o, spain[0], 'Budapest', 'HU', 47.4979, 19.0402),
      pin(o, spain[1], 'Bilbao', 'ES', 43.263, -2.935),
      pin(o, spain[2], 'Gorliz', 'ES', 43.4167, -2.9333),
      pin(o, spain[3], 'Barcelona', 'ES', 41.3874, 2.1686),
      pin(o, spain[4], 'Arenys', 'ES', 41.5811, 2.55),
      pin(o, spain[5], 'Cadaqués', 'ES', 42.2886, 3.2775),
    ],
    [
      link(o, 'c1c1c1c1-0000-4000-8000-000000000001', spain[0], spain[1], 'PLANE'),
      link(o, 'c1c1c1c1-0000-4000-8000-000000000002', spain[1], spain[2], 'TRAIN'),
      link(o, 'c1c1c1c1-0000-4000-8000-000000000003', spain[0], spain[3], 'PLANE'),
      link(o, 'c1c1c1c1-0000-4000-8000-000000000004', spain[3], spain[4], 'CAR'),
      link(o, 'c1c1c1c1-0000-4000-8000-000000000005', spain[4], spain[5], 'CAR'),
    ],
  )
  const m = IDS.amber
  const baltic = ['b1', 'b2', 'b3', 'b4'].map(
    (k, i) => `${k}${k}${k}${k}${k}${k}${k}${k}-0000-4000-8000-00000000000${i}`,
  )
  add(
    m,
    'Trip',
    'amber',
    [
      pin(m, baltic[0], 'Helsinki', 'FI', 60.1699, 24.9384),
      pin(m, baltic[1], 'Tallinn', 'EE', 59.437, 24.7536),
      pin(m, baltic[2], 'Riga', 'LV', 56.9496, 24.1052),
      pin(m, baltic[3], 'Vilnius', 'LT', 54.6872, 25.2797),
    ],
    [
      link(m, 'd1d1d1d1-0000-4000-8000-000000000001', baltic[0], baltic[1], 'BUS'),
      link(m, 'd1d1d1d1-0000-4000-8000-000000000002', baltic[1], baltic[2], 'BUS'),
      link(m, 'd1d1d1d1-0000-4000-8000-000000000003', baltic[2], baltic[3], 'TRAIN'),
    ],
  )
  add(IDS.empty, 'Empty trip', 'green', [], [])
  add(IDS.long, 'x'.repeat(70), 'violet', [], [])
  return projects
}

export function startMock({ dist, cluster = 'http://host.docker.internal:9000', port = 4173 }) {
  // `expired`: every API call answers 401 (the session ended); `locale`: the language the settings answer with
  const state = { projects: seed(), log: [], expired: false, locale: 'en' }
  const target = new URL(cluster)
  const view = (p) => ({ ...p.project, pinCount: p.pins.length })
  const send = (res, status, body, type = 'application/json') => {
    res.writeHead(status, { 'content-type': type, 'set-cookie': 'XSRF-TOKEN=e2e; Path=/' })
    res.end(body === undefined ? '' : JSON.stringify(body))
  }
  const problem = (res, status, code) =>
    send(res, status, { type: 'about:blank', title: code, status, code }, 'application/problem+json')
  const body = (req) =>
    new Promise((resolve) => {
      let raw = ''
      req.on('data', (c) => (raw += c))
      req.on('end', () => resolve(raw ? JSON.parse(raw) : {}))
    })
  const proxy = (req, res) => {
    const out = http.request(
      {
        host: target.hostname,
        port: target.port,
        path: req.url,
        method: req.method,
        headers: { ...req.headers, host: 'pinmap.localhost:9000' },
      },
      (back) => {
        res.writeHead(back.statusCode ?? 502, back.headers)
        back.pipe(res)
      },
    )
    out.on('error', () => problem(res, 502, 'proxy'))
    req.pipe(out)
  }
  const leastUsed = () => {
    const count = Object.fromEntries(PALETTE.map((c) => [c, 0]))
    for (const p of state.projects.values()) count[p.project.color]++
    return PALETTE.reduce((best, c) => (count[c] < count[best] ? c : best), PALETTE[0])
  }

  async function api(req, res, url) {
    const method = req.method
    const parts = url.pathname.replace('/api/v1/', '').split('/')
    if (method !== 'GET') state.log.push(`${method} ${url.pathname}`)
    if (state.expired) return problem(res, 401, 'unauthorized')
    if (url.pathname === '/api/v1/me')
      return send(res, 200, { id: randomUUID(), displayName: 'E2E user', avatarUrl: null })
    if (url.pathname === '/api/v1/portal') return send(res, 200, { appsUrl: null })
    if (url.pathname === '/api/v1/settings')
      return send(res, 200, {
        userId: randomUUID(),
        timezone: 'UTC',
        locale: state.locale,
        createdAt: now(),
        updatedAt: now(),
      })
    if (parts[0] !== 'projects') return problem(res, 404, 'not_found')
    if (parts.length === 1) {
      if (method === 'GET') return send(res, 200, [...state.projects.values()].map(view))
      return problem(res, 405, 'method')
    }
    const id = parts[1]
    const entry = state.projects.get(id)
    if (parts.length === 2) {
      if (method === 'GET')
        return entry
          ? send(res, 200, { project: view(entry), pins: entry.pins, connections: entry.connections })
          : problem(res, 404, 'not_found')
      if (method === 'DELETE') {
        state.projects.delete(id)
        return send(res, 204)
      }
      if (method === 'PUT') {
        const b = await body(req)
        if (entry) {
          Object.assign(entry.project, { name: b.name, description: b.description ?? null, updatedAt: now() })
          if (b.color) entry.project.color = b.color
          return send(res, 200, view(entry))
        }
        const project = {
          id,
          name: b.name,
          color: b.color ?? leastUsed(),
          description: b.description ?? null,
          role: 'OWNER',
          shared: false,
          clonedFromId: null,
          createdAt: now(),
          updatedAt: now(),
        }
        state.projects.set(id, { project, share: null, pins: [], connections: [] })
        return send(res, 201, view(state.projects.get(id)))
      }
    }
    if (!entry) return problem(res, 404, 'not_found')
    const [kind, sub] = [parts[2], parts[3]]
    if (kind === 'share') {
      // one active link per project; the flag of the project follows it, as on the real server
      if (method === 'GET') return entry.share ? send(res, 200, entry.share) : problem(res, 404, 'not_found')
      if (method === 'PUT') {
        entry.share ??= {
          token: randomUUID().replaceAll('-', '').padEnd(43, 'x'),
          url: '',
          createdAt: now(),
        }
        entry.share.url = `${req.headers.origin ?? 'http://localhost'}/shared/${entry.share.token}`
        entry.project.shared = true
        return send(res, 200, entry.share)
      }
      if (method === 'DELETE') {
        entry.share = null
        entry.project.shared = false
        return send(res, 204)
      }
    }
    if (kind === 'pins' && sub) {
      if (method === 'PUT') {
        const b = await body(req)
        const found = entry.pins.find((p) => p.id === sub)
        if (found) {
          found.place = b.place
          return send(res, 200, found)
        }
        const created = { id: sub, projectId: id, place: b.place, createdAt: now() }
        entry.pins.push(created)
        return send(res, 201, created)
      }
      if (method === 'DELETE') {
        const degree = entry.connections.filter((c) => c.pinAId === sub || c.pinBId === sub).length
        if (degree >= 2) return problem(res, 409, 'pin_has_connections')
        entry.pins = entry.pins.filter((p) => p.id !== sub)
        entry.connections = entry.connections.filter((c) => c.pinAId !== sub && c.pinBId !== sub)
        return send(res, 204)
      }
    }
    if (kind === 'connections' && sub) {
      if (method === 'PUT') {
        const b = await body(req)
        const same = (c) =>
          (c.pinAId === b.pinAId && c.pinBId === b.pinBId) || (c.pinAId === b.pinBId && c.pinBId === b.pinAId)
        const found = entry.connections.find((c) => c.id === sub)
        if (found) {
          found.transport = b.transport
          return send(res, 200, found)
        }
        if (b.pinAId === b.pinBId) return problem(res, 422, 'self_connection')
        if (entry.connections.some(same)) return problem(res, 409, 'connection_exists')
        const created = {
          id: sub,
          projectId: id,
          pinAId: b.pinAId,
          pinBId: b.pinBId,
          transport: b.transport,
          createdAt: now(),
        }
        entry.connections.push(created)
        return send(res, 201, created)
      }
      if (method === 'DELETE') {
        entry.connections = entry.connections.filter((c) => c.id !== sub)
        return send(res, 204)
      }
    }
    return problem(res, 404, 'not_found')
  }

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    try {
      if (url.pathname === '/__reset') {
        Object.assign(state, { projects: seed(), log: [], expired: false, locale: 'en' })
        return send(res, 200, { reset: true })
      }
      if (url.pathname === '/__expire') {
        state.expired = true
        return send(res, 200, { expired: true })
      }
      if (url.pathname.startsWith('/__locale/')) {
        state.locale = url.pathname.split('/').pop()
        return send(res, 200, { locale: state.locale })
      }
      if (url.pathname === '/__state')
        return send(res, 200, {
          projects: [...state.projects.values()].map((p) => ({ ...view(p), connections: p.connections })),
          log: state.log,
        })
      if (
        url.pathname.startsWith('/tiles/') ||
        url.pathname.startsWith('/api/v1/geo/') ||
        url.pathname === '/api/v1/info'
      )
        return proxy(req, res)
      if (url.pathname.startsWith('/api/v1/')) return await api(req, res, url)
      let file = path.join(dist, url.pathname)
      if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory())
        file = path.join(dist, 'index.html')
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' })
      fs.createReadStream(file).pipe(res)
    } catch (error) {
      problem(res, 500, String(error))
    }
  })
  return new Promise((resolve) =>
    server.listen(port, () => resolve({ server, state, url: `http://localhost:${port}` })),
  )
}
