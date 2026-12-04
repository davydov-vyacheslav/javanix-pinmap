import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { components } from '../../api/schema'
import { SharedPage } from './SharedPage'

// the map needs WebGL; the screen around it is what is tested here
vi.mock('../map/MapView', () => ({ MapView: () => <div data-testid="map" /> }))

type ProjectWithPins = components['schemas']['ProjectWithPins']

const TOKEN = 'AbCdEfGhIjKlMnOpQrStUv'
const shared: ProjectWithPins = {
  project: {
    id: '3f2b1c9e-8a4d-4e6f-9b1a-0c2d3e4f5a6b',
    name: 'Spain trip',
    color: 'teal',
    role: 'VIEWER',
    shared: true,
    pinCount: 2,
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-02T00:00:00Z',
  },
  pins: [
    {
      id: 'a',
      projectId: 'p',
      place: { name: 'Budapest', countryCode: 'HU', lat: 47.5, lon: 19 },
      createdAt: '2026-01-01T00:00:01Z',
    },
    {
      id: 'b',
      projectId: 'p',
      place: { name: 'Bilbao', countryCode: 'ES', lat: 43.3, lon: -2.9 },
      createdAt: '2026-01-01T00:00:02Z',
    },
  ],
  connections: [
    { id: 'c', projectId: 'p', pinAId: 'a', pinBId: 'b', transport: 'PLANE', createdAt: '2026-01-01T00:00:03Z' },
  ],
}

function server(handlers: Record<string, () => Response>) {
  const calls: { method: string; path: string; body: string }[] = []
  vi.stubGlobal('fetch', async (request: Request) => {
    const path = new URL(request.url).pathname
    calls.push({ method: request.method, path, body: await request.clone().text() })
    const handler = handlers[`${request.method} ${path}`]
    return handler ? handler() : new Response('{}', { status: 500 })
  })
  return calls
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

function renderPage(signedIn: boolean, autoClone = false) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <SharedPage token={TOKEN} signedIn={signedIn} autoClone={autoClone} />
    </QueryClientProvider>,
  )
}

afterEach(() => {
  window.history.replaceState(null, '', '/')
})

describe('SharedPage', () => {
  it('shows the project read only: banner, pins, no edit controls', async () => {
    server({ [`GET /api/v1/shared/${TOKEN}`]: () => json(shared) })
    renderPage(false)
    expect(await screen.findByText('Shared project, read only')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Spain trip' })).toBeInTheDocument()
    // the pins are on the map, which has no side panel to list them in; a viewer cannot edit what is on it
    expect(await screen.findByTestId('map')).toBeInTheDocument()
    expect(screen.queryByRole('complementary')).toBeNull()
    expect(screen.queryByRole('button', { name: /add pin/i })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Project menu' })).toBeNull()
    expect(screen.queryByRole('button', { name: /connect|disconnect/i })).toBeNull()
  })

  it('offers sign-in instead of cloning to a visitor without a session', async () => {
    server({ [`GET /api/v1/shared/${TOKEN}`]: () => json(shared) })
    renderPage(false)
    expect(await screen.findByRole('button', { name: 'Sign in to clone' })).toBeInTheDocument()
  })

  it('says so when the link is revoked or unknown', async () => {
    server({ [`GET /api/v1/shared/${TOKEN}`]: () => json({ title: 'Not found', status: 404, code: 'not_found' }, 404) })
    renderPage(false)
    expect(await screen.findByText('This link is no longer available.')).toBeInTheDocument()
    expect(screen.queryByTestId('map')).toBeNull()
    // the screen says where the visitor is
    expect(screen.getByText('Pin-map')).toBeInTheDocument()
  })

  it('names the app on the screen of a link that failed to load', async () => {
    server({ [`GET /api/v1/shared/${TOKEN}`]: () => json({ title: 'Boom', status: 500, code: 'unknown' }, 500) })
    renderPage(false)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(screen.getByText('Pin-map')).toBeInTheDocument()
  })

  it('keeps the name of a copy within the 120 characters of a project name', async () => {
    const long = { ...shared, project: { ...shared.project, name: 'x'.repeat(120) } }
    const copy = { ...shared.project, id: '11111111-2222-4333-8444-555555555555', role: 'OWNER' as const }
    const calls = server({
      [`GET /api/v1/shared/${TOKEN}`]: () => json(long),
      [`POST /api/v1/shared/${TOKEN}/clone`]: () => json(copy, 201),
    })
    renderPage(true)
    await userEvent.click(await screen.findByRole('button', { name: 'Clone to my projects' }))
    await waitFor(() => expect(calls.some((c) => c.method === 'POST')).toBe(true))
    const body = JSON.parse(calls.find((c) => c.method === 'POST')!.body) as { name: string }
    expect(Array.from(body.name).length).toBeLessThanOrEqual(120)
    expect(body.name.startsWith('Copy of x')).toBe(true)
  })

  it('clones for a signed-in visitor with a client id, then opens the copy', async () => {
    const copy = { ...shared.project, id: '11111111-2222-4333-8444-555555555555', role: 'OWNER' as const }
    const calls = server({
      [`GET /api/v1/shared/${TOKEN}`]: () => json(shared),
      [`POST /api/v1/shared/${TOKEN}/clone`]: () => json(copy, 201),
    })
    renderPage(true)
    await userEvent.click(await screen.findByRole('button', { name: 'Clone to my projects' }))
    await waitFor(() => expect(window.location.pathname).toBe(`/p/${copy.id}`))
    const post = calls.find((c) => c.method === 'POST')!
    const body = JSON.parse(post.body) as { newProjectId: string; name: string }
    expect(body.newProjectId).toMatch(/^[0-9a-f-]{36}$/)
    expect(body.name).toBe('Copy of Spain trip')
  })

  it('runs the clone started before sign-in once, when asked to', async () => {
    const copy = { ...shared.project, id: '11111111-2222-4333-8444-555555555555', role: 'OWNER' as const }
    const calls = server({
      [`GET /api/v1/shared/${TOKEN}`]: () => json(shared),
      [`POST /api/v1/shared/${TOKEN}/clone`]: () => json(copy, 201),
    })
    renderPage(true, true)
    await waitFor(() => expect(window.location.pathname).toBe(`/p/${copy.id}`))
    expect(calls.filter((c) => c.method === 'POST')).toHaveLength(1)
  })
})
