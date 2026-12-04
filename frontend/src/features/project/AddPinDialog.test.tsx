import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../../api/problems'
import { findCitiesNearby, searchCities } from '../map/geoQueries'
import { AddPinDialog } from './AddPinDialog'

vi.mock('../map/geoQueries', () => ({
  findCitiesNearby: vi.fn(async () => [
    {
      city: { geonamesId: 1, name: 'Bilbao', countryCode: 'ES', region: 'Basque Country', lat: 43.26, lon: -2.93 },
      distanceKm: 0.8,
    },
  ]),
  searchCities: vi.fn(async () => []),
  DEFAULT_RADIUS_KM: 10,
}))

const POINT = { lat: 36.12, lon: -5.35 }

function renderDialog(
  point: { lat: number; lon: number } | null,
  props: Partial<Parameters<typeof AddPinDialog>[0]> = {},
) {
  const onPick = vi.fn()
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={client}>
      <AddPinDialog point={point} busy={false} error={null} onPick={onPick} onClose={() => {}} {...props} />
    </QueryClientProvider>,
  )
  return onPick
}

describe('a spot without a city', () => {
  it('offers the point itself and needs a typed label before the pin can be added', async () => {
    renderDialog(POINT)
    await userEvent.click(await screen.findByRole('button', { name: 'Use this point' }))
    expect(screen.getByRole('dialog', { name: 'Pin without a city' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add pin' })).toBeDisabled()
    expect(screen.getByText('Type a label to add the pin.')).toBeInTheDocument()
  })

  it('sends the label as the name and no country', async () => {
    const onPick = renderDialog(POINT)
    await userEvent.click(await screen.findByRole('button', { name: 'Use this point' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Label' }), 'Camp by the lake')
    expect(screen.getByRole('button', { name: 'Add pin' })).toBeEnabled()
    await userEvent.click(screen.getByRole('button', { name: 'Add pin' }))
    expect(onPick).toHaveBeenCalledTimes(1)
    const place = onPick.mock.calls[0]![0]
    expect(place).toEqual({ name: 'Camp by the lake', lat: 36.12, lon: -5.35 })
    expect(place).not.toHaveProperty('countryCode')
  })

  it('keeps the button disabled for a label of only spaces, and sends nothing', async () => {
    const onPick = renderDialog(POINT)
    await userEvent.click(await screen.findByRole('button', { name: 'Use this point' }))
    await userEvent.type(screen.getByRole('textbox', { name: 'Label' }), '   ')
    expect(screen.getByRole('button', { name: 'Add pin' })).toBeDisabled()
    await userEvent.keyboard('{Enter}')
    expect(onPick).not.toHaveBeenCalled()
  })

  it('does not take more than 120 characters', async () => {
    renderDialog(POINT)
    await userEvent.click(await screen.findByRole('button', { name: 'Use this point' }))
    expect(screen.getByRole('textbox', { name: 'Label' })).toHaveAttribute('maxlength', '120')
  })

  it('goes back to the list without sending anything', async () => {
    const onPick = renderDialog(POINT)
    await userEvent.click(await screen.findByRole('button', { name: 'Use this point' }))
    await userEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(screen.getByRole('dialog', { name: 'Add pin' })).toBeInTheDocument()
    expect(onPick).not.toHaveBeenCalled()
  })

  it('shows the translated message of a rejected request in the label step', async () => {
    renderDialog(POINT, { error: new ApiError({ title: 't', status: 400, code: 'validation' }) })
    await userEvent.click(await screen.findByRole('button', { name: 'Use this point' }))
    expect(screen.getByRole('alert')).toHaveTextContent('The value is not valid.')
  })
})

describe('a city near the point', () => {
  it('is offered first and keeps its own country', async () => {
    const onPick = renderDialog(POINT)
    await userEvent.click(await screen.findByRole('button', { name: /Bilbao, Basque Country, Spain \(ES\)/ }))
    expect(onPick).toHaveBeenCalledWith({ name: 'Bilbao', countryCode: 'ES', lat: 43.26, lon: -2.93 })
  })

  it('does not give the point a country: it still needs its own label', async () => {
    const onPick = renderDialog(POINT)
    await screen.findByRole('button', { name: /Bilbao/ })
    await userEvent.click(screen.getByRole('button', { name: 'Use this point' }))
    expect(screen.getByRole('button', { name: 'Add pin' })).toBeDisabled()
    expect(onPick).not.toHaveBeenCalled()
  })
})

describe('adding from the top bar, with no tapped point', () => {
  it('has no point to use', () => {
    renderDialog(null)
    expect(screen.queryByRole('button', { name: 'Use this point' })).toBeNull()
  })

  it('puts the cursor in the search field', () => {
    renderDialog(null)
    expect(screen.getByRole('searchbox', { name: 'Search city' })).toHaveFocus()
  })
})

describe('after a tap on the map', () => {
  const city = (id: number, name: string) => ({
    city: { geonamesId: id, name, countryCode: 'ES', region: null, lat: 40 + id / 100, lon: -3 },
    distanceKm: id,
  })

  it('shows the tapped point first and does not start the keyboard: the search field is not focused', async () => {
    renderDialog(POINT)
    const first = await screen.findByRole('button', { name: 'Use this point' })
    expect(first).toHaveFocus()
    expect(screen.getByRole('searchbox', { name: 'Search city' })).not.toHaveFocus()
    await screen.findByRole('button', { name: /^Bilbao/ })
    const buttons = screen.getAllByRole('button').map((b) => b.textContent)
    expect(buttons.indexOf('Use this point')).toBeLessThan(buttons.findIndex((b) => b?.startsWith('Bilbao')))
  })

  it('lists at most the three nearest cities, with a control for the others', async () => {
    vi.mocked(findCitiesNearby).mockResolvedValueOnce([1, 2, 3, 4, 5].map((i) => city(i, `City ${i}`)))
    renderDialog(POINT)
    expect(await screen.findByRole('button', { name: /^City 3/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /^City 4/ })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: '2 more cities' }))
    expect(screen.getByRole('button', { name: /^City 5/ })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show fewer' }))
    expect(screen.queryByRole('button', { name: /^City 4/ })).toBeNull()
  })

  it('says it is looking while the cities load, with the tapped point already there', async () => {
    vi.mocked(findCitiesNearby).mockImplementationOnce(() => new Promise(() => {}))
    renderDialog(POINT)
    expect(await screen.findByText('Looking for cities nearby…')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Use this point' })).toBeInTheDocument()
  })

  it('says so when there is no city near, and still offers the point', async () => {
    vi.mocked(findCitiesNearby).mockResolvedValueOnce([])
    renderDialog(POINT)
    expect(await screen.findByText('There is no city near this point.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Use this point' })).toBeInTheDocument()
  })
})

describe('the city search', () => {
  const BILBAO = { geonamesId: 1, name: 'Bilbao', countryCode: 'ES', region: 'Basque Country', lat: 43.26, lon: -2.93 }

  it('lists the cities for what is typed, with region and country, and adds the chosen one with its own place', async () => {
    vi.mocked(searchCities).mockResolvedValueOnce([BILBAO])
    const onPick = renderDialog(null)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search city' }), 'Bilb')
    const row = await screen.findByRole('button', { name: 'Bilbao, Basque Country, Spain (ES)' })
    expect(searchCities).toHaveBeenLastCalledWith('Bilb', 10, expect.anything())
    await userEvent.click(row)
    expect(onPick).toHaveBeenCalledExactlyOnceWith({ name: 'Bilbao', countryCode: 'ES', lat: 43.26, lon: -2.93 })
  })

  it('also works when the form was opened from a tap on the map', async () => {
    vi.mocked(searchCities).mockResolvedValueOnce([BILBAO])
    renderDialog(POINT)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search city' }), 'Bilb')
    expect(await screen.findByRole('button', { name: 'Bilbao, Basque Country, Spain (ES)' })).toBeInTheDocument()
  })

  it('searches for names in any script, here Cyrillic', async () => {
    vi.mocked(searchCities).mockResolvedValueOnce([])
    renderDialog(null)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search city' }), 'Будапешт')
    expect(await screen.findByText(/No city found/)).toBeInTheDocument()
    expect(searchCities).toHaveBeenLastCalledWith('Будапешт', 10, expect.anything())
  })

  it('says it is searching while the answer is on its way', async () => {
    vi.mocked(searchCities).mockImplementationOnce(() => new Promise(() => {}))
    renderDialog(null)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search city' }), 'Bilb')
    expect(await screen.findByText('Searching…')).toBeInTheDocument()
  })

  it('asks for two characters before it searches', async () => {
    renderDialog(null)
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search city' }), 'B')
    expect(await screen.findByText(/at least 2 characters/i)).toBeInTheDocument()
  })
})
