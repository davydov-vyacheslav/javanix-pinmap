import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { SettingsPage, SOURCE_URL } from './SettingsPage'

function renderPage() {
  vi.stubGlobal(
    'fetch',
    async () =>
      new Response(JSON.stringify({ version: '1.2.3', commit: 'abc' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
  )
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <SettingsPage
        name="Ann"
        settings={{
          userId: 'u',
          timezone: 'UTC',
          locale: 'en',
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
        }}
        settingsError={null}
      />
    </QueryClientProvider>,
  )
}

describe('the settings screen', () => {
  it('links to the source code next to the licence (AGPL section 13)', () => {
    renderPage()
    expect(screen.getByText('AGPL-3.0-or-later')).toBeInTheDocument()
    const link = screen.getByRole('link', { name: /github\.com\/davydov-vyacheslav\/javanix-pinmap/ })
    expect(link).toHaveAttribute('href', SOURCE_URL)
    expect(SOURCE_URL).toBe('https://github.com/davydov-vyacheslav/javanix-pinmap')
  })

  it('draws the destructive action in the danger colour', () => {
    renderPage()
    expect(screen.getByRole('button', { name: 'Delete account' }).className).toContain('pw-btn--danger-outline')
  })
})
