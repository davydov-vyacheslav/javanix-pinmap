// Browser scenarios for the signed-in screens, run against the mock API of mock-server.mjs (see README.md).
// Usage (inside the Playwright container): node e2e/scenarios.mjs [name ...]   Screenshots go to $OUT (default e2e/out).
//
// Waits are on conditions (the map has rendered, a request has reached the mock, an element is there), never on fixed sleeps: the
// browser renders with software WebGL, and how long that takes varies from run to run.
import { chromium } from 'playwright'
import path from 'node:path'
import fs from 'node:fs'
import { IDS, startMock } from './mock-server.mjs'

const root = path.resolve(import.meta.dirname, '..')
const out = process.env.OUT ?? path.join(root, 'e2e', 'out')
fs.mkdirSync(out, { recursive: true })
const { server, url } = await startMock({
  dist: path.join(root, process.env.DIST ?? 'dist-e2e'),
  cluster: process.env.CLUSTER ?? 'http://host.docker.internal:9000',
})
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})

const results = []
const record = (name, ok, detail = '') => {
  results.push({ name, ok })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  ' + detail : ''}`)
}
const get = async (page, p) => (await page.request.get(`${url}${p}`)).json()
const state = (page) => get(page, '/__state')
const reset = () => fetch(`${url}/__reset`)
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** Polls until `fn` gives something true (returns it) or the time is up (returns false). */
async function until(fn, { timeout = 15000, step = 100 } = {}) {
  const t0 = Date.now()
  for (;;) {
    const value = await fn().catch(() => false)
    if (value) return value
    if (Date.now() - t0 > timeout) return false
    await sleep(step)
  }
}

const PHONE = { width: 360, height: 640 }
const PHONE_BIG = { width: 390, height: 844 }
const DESKTOP = { width: 1280, height: 800 }

async function open(pathname, { scheme = 'light', size = DESKTOP, touch = false } = {}) {
  await reset()
  const context = await browser.newContext({
    viewport: size,
    colorScheme: scheme,
    ...(touch ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}),
  })
  const page = await context.newPage()
  page.requests = []
  page.on('request', (r) => page.requests.push(r.url()))
  page.on('pageerror', (e) => console.log(`  [pageerror] ${String(e).slice(0, 200)}`))
  await page.goto(url + pathname, { waitUntil: 'load' })
  return page
}

/** The screen position of a place on the map. */
const at = (page, lat, lon) =>
  page.evaluate(
    ([la, lo]) => {
      const map = window.__pinmapMap
      const p = map.project([lo, la])
      const box = map.getCanvas().getBoundingClientRect()
      return { x: box.left + p.x, y: box.top + p.y }
    },
    [lat, lon],
  )
/** The map has its style, its layers and its tiles, and has stopped moving: what is drawn is what is there. */
const rendered = (page, timeout = 60000) =>
  page.waitForFunction(
    () => {
      const m = window.__pinmapMap
      return !!m && m.isStyleLoaded() && !!m.getLayer('flags') && m.areTilesLoaded() && !m.isMoving()
    },
    null,
    { timeout, polling: 100 },
  )
const shot = (page, name) => page.screenshot({ path: path.join(out, `${name}.png`) })
const paint = (page, layer, prop = 'line-color') =>
  page.evaluate(([l, p]) => window.__pinmapMap.getPaintProperty(l, p), [layer, prop])
const box = (locator) =>
  locator.evaluate((el) => {
    const r = el.getBoundingClientRect()
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height }
  })
const overlaps = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
const noDialog = (page) => until(async () => (await page.getByRole('dialog').count()) === 0, { timeout: 8000 })
/** A click on the flag of a pin (the flag stands above and to the right of the place). */
async function clickFlag(page, lat, lon, dx = 12, dy = -28) {
  const g = await at(page, lat, lon)
  await page.mouse.click(g.x + dx, g.y + dy)
}
const BUDAPEST = [47.4979, 19.0402]
const BILBAO = [43.263, -2.935]
const GORLIZ = [43.4167, -2.9333]
const CADAQUES = [42.2886, 3.2775]
const ARENYS = [41.5811, 2.55]
const connectionState = async (page, projectId = IDS.orange) =>
  (await state(page)).projects.find((p) => p.id === projectId).connections

const scenarios = {
  async dialogs() {
    const page = await open('/')
    await page.getByRole('button', { name: 'New project' }).first().click()
    await page.getByRole('dialog').getByRole('textbox').fill('Same name')
    await page.getByRole('dialog').getByRole('button', { name: 'Create' }).click()
    await page.waitForURL(/\/p\//)
    const closed = await noDialog(page)
    record('new project from the list closes the dialog', closed)
    // the second one is opened from the side navigation of the project screen, which stays mounted
    await page.getByText('New project', { exact: true }).first().click()
    await page.getByRole('dialog').getByRole('textbox').fill('Same name')
    const create = page.getByRole('dialog').getByRole('button', { name: 'Create' })
    await create.click()
    record('new project from the project screen closes the dialog', await noDialog(page))
    await create.click({ timeout: 1000 }).catch(() => {})
    await until(async () => (await state(page)).projects.filter((p) => p.name === 'Same name').length >= 2)
    await sleep(400)
    const count = (await state(page)).projects.filter((p) => p.name === 'Same name').length
    record('saving twice cannot make two projects', count === 2, `projects named "Same name": ${count}`)
    await shot(page, 'dialogs')
    await page.context().close()
  },

  async uxPolish() {
    const page = await open('/')
    record('"/" opens a project with the side navigation', !!(await page.waitForURL(/\/p\//, { timeout: 15000 }).then(() => true).catch(() => false)))
    await rendered(page)
    record('no "Projects" entry in the side navigation', (await page.getByRole('link', { name: 'Projects', exact: true }).count()) === 0)
    record('no top bar with a project menu', (await page.getByRole('button', { name: 'Project menu' }).count()) === 0)
    record(
      'Fit to project is a map control next to the zoom buttons',
      (await page.locator('.maplibregl-ctrl-top-right button[aria-label="Fit to project"]').count()) === 1,
    )
    // clusters: zoomed out far enough the flags of the project share circles
    await page.evaluate(() => window.__pinmapMap.jumpTo({ center: [10, 40], zoom: 2 }))
    await rendered(page)
    const clusters = await until(
      () => page.evaluate(() => window.__pinmapMap.queryRenderedFeatures({ layers: ['clusters'] }).length > 0),
      { timeout: 20000 },
    )
    record('flags that are close share a circle with their number', !!clusters)
    await shot(page, 'ux-clusters')
    const before = await page.evaluate(() => window.__pinmapMap.getZoom())
    const circle = await page.evaluate(() => {
      const map = window.__pinmapMap
      const f = map.queryRenderedFeatures({ layers: ['clusters'] })[0]
      const p = map.project(f.geometry.coordinates)
      const box = map.getCanvas().getBoundingClientRect()
      return { x: box.left + p.x, y: box.top + p.y }
    })
    await page.mouse.click(circle.x, circle.y)
    const zoomed = await until(() => page.evaluate((z) => window.__pinmapMap.getZoom() > z + 0.5, before), { timeout: 10000 })
    record('a press on a circle zooms in', !!zoomed)
    // the actions of the open project: a drop-down under the name in the header
    await page.getByRole('banner').getByRole('button', { name: /Project actions/ }).click()
    const items = (await page.getByRole('menuitem').allTextContents()).join('|')
    record('the name in the header drops Rename, Colour, Duplicate, Share, Delete', items === 'Rename|Colour|Duplicate|Share|Delete project', items)
    await shot(page, 'ux-menu')
    await page.keyboard.press('Escape')
    // collapsed: tooltip with the name, painted above the map
    await page.getByRole('button', { name: /hide navigation/i }).click()
    await page.locator('aside a[href^="/p/"]').first().hover()
    const tip = await until(async () => (await page.locator('.pw-rail-tip').count()) === 1, { timeout: 5000 })
    // painted above the map: see ux-rail.png (the tooltip ignores the pointer, so a hit test cannot tell)
    record('the collapsed rail shows the project name in a tooltip', !!tip)
    await shot(page, 'ux-rail')
    await page.getByRole('button', { name: /show navigation/i }).click()
    // a press on a connection only shows; the menu changes the mode
    await page.evaluate(() => window.__pinmapMap.jumpTo({ center: [-2.934, 43.34], zoom: 10 }))
    await rendered(page)
    const leg = await at(page, 43.34, -2.934)
    if (leg) {
      await page.mouse.click(leg.x, leg.y)
      await sleep(400)
      const dialog = page.getByRole('dialog').first()
      record('a press on a connection shows a read-only card', (await dialog.count()) === 1 && (await dialog.getByRole('button').count()) === 0)
      await shot(page, 'ux-card')
    } else record('a press on a connection shows a read-only card', false, 'no thread found')
    await page.context().close()
  },

  async dragLink() {
    const page = await open(`/p/${IDS.empty}`)
    await rendered(page)
    await page.evaluate(async (id) => {
      const pins = [
        ['aaaaaaaa-0000-4000-8000-000000000001', 'Alpha', 40, -3],
        ['aaaaaaaa-0000-4000-8000-000000000002', 'Beta', 40, 3],
      ]
      for (const [pid, name, lat, lon] of pins)
        await fetch(`/api/v1/projects/${id}/pins/${pid}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ place: { name, countryCode: 'ES', lat, lon } }),
        })
    }, IDS.empty)
    await page.reload()
    await rendered(page)
    await page.evaluate(() => window.__pinmapMap.jumpTo({ center: [0, 40], zoom: 5 }))
    await rendered(page)
    await until(() => page.evaluate(() => window.__pinmapMap.queryRenderedFeatures({ layers: ['flags-loose'] }).length === 2), { timeout: 15000 })
    const a = await at(page, 40, -3)
    const b = await at(page, 40, 3)
    // a mouse drag from the flag itself draws the line and does not pan
    const centre = await page.evaluate(() => window.__pinmapMap.getCenter().lng)
    await page.mouse.move(a.x + 12, a.y - 28)
    await page.mouse.down()
    await page.mouse.move(a.x + 100, a.y - 20, { steps: 5 })
    const live = await until(() => page.evaluate(() => window.__pinmapMap.queryRenderedFeatures({ layers: ['rubber'] }).length > 0), { timeout: 5000 })
    record('dragging from a flag draws a line', !!live)
    record('the map did not pan', Math.abs((await page.evaluate(() => window.__pinmapMap.getCenter().lng)) - centre) < 0.01)
    await page.mouse.move(b.x + 12, b.y - 28, { steps: 8 })
    await page.mouse.up()
    const popover = page.getByRole('dialog', { name: 'Alpha – Beta' })
    record('dropping on another flag asks for the transport', await popover.waitFor({ timeout: 5000 }).then(() => true).catch(() => false))
    await shot(page, 'drag-drop')
    await popover.getByRole('button', { name: 'Car' }).click()
    const made = await until(async () => (await connectionState(page, IDS.empty)).length === 1, { timeout: 8000 })
    record('choosing Car creates the connection', !!made)
    // a drag that is interrupted leaves no line
    await page.mouse.move(a.x + 12, a.y - 28)
    await page.mouse.down()
    await page.mouse.move(a.x + 120, a.y + 60, { steps: 5 })
    await until(() => page.evaluate(() => window.__pinmapMap.queryRenderedFeatures({ layers: ['rubber'] }).length > 0), { timeout: 5000 })
    await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    const gone = await until(() => page.evaluate(() => window.__pinmapMap.queryRenderedFeatures({ layers: ['rubber'] }).length === 0), { timeout: 5000 })
    record('a lost pointer removes the line', !!gone)
    await page.mouse.up()
    await page.context().close()
  },

  async search() {
    const page = await open(`/p/${IDS.orange}`)
    await rendered(page)
    await page.getByRole('button', { name: '+ Add pin' }).click()
    const field = page.getByLabel('Search city')
    record('the Add pin form has a search field', (await field.count()) > 0)
    record(
      'the search field has the cursor when the form is opened by the button',
      await field.evaluate((el) => el === document.activeElement),
    )
    await field.fill('Bilb')
    const row = page.getByRole('button', { name: /Bilbao/ }).first()
    const found = await row.waitFor({ timeout: 12000 }).then(
      () => true,
      () => false,
    )
    record('typing "Bilb" lists Bilbao', found)
    if (found) {
      const label = await row.innerText()
      record('the result names the country in words and keeps the code', /Spain \(ES\)/.test(label), `"${label}"`)
      await shot(page, 'search')
      await row.click()
      const added = await until(
        async () => (await state(page)).projects.find((p) => p.id === IDS.orange).pinCount === 7,
      )
      record('choosing a city adds the pin', !!added)
    }
    await page.context().close()
  },

  async searchFromMap() {
    const page = await open(`/p/${IDS.orange}`)
    await rendered(page)
    await page.mouse.click(DESKTOP.width - 400, DESKTOP.height - 130)
    await page.getByRole('button', { name: 'Add pin here' }).click()
    const field = page.getByRole('searchbox', { name: 'Search city' })
    record(
      'after a tap on the map the search field does not take the cursor',
      !(await field.evaluate((el) => el === document.activeElement)),
    )
    await field.fill('Bilb')
    const found = await page
      .getByRole('button', { name: /Bilbao/ })
      .first()
      .waitFor({ timeout: 12000 })
      .then(
        () => true,
        () => false,
      )
    record('search works in the form opened from a tap on the map', found)
    await shot(page, 'search-from-map')
    await page.context().close()
  },

  async searchCyrillic() {
    const page = await open(`/p/${IDS.orange}`)
    await rendered(page)
    await page.getByRole('button', { name: '+ Add pin' }).click()
    await page.getByRole('searchbox', { name: 'Search city' }).fill('Будапешт')
    const found = await page
      .getByRole('button', { name: /Budapest|Будапешт/ })
      .first()
      .waitFor({ timeout: 12000 })
      .then(
        () => true,
        () => false,
      )
    record('a Russian name finds the city', found)
    await shot(page, 'search-cyrillic')
    await page.context().close()
  },

  async connection() {
    const page = await open(`/p/${IDS.orange}`)
    await rendered(page)
    const a = await at(page, ...BUDAPEST)
    const b = await at(page, ...BILBAO)
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    await page.mouse.click(mid.x, mid.y)
    const card = page.getByRole('dialog').first()
    await card.waitFor({ timeout: 8000 })
    const text = (await card.innerText()).replace(/\s+/g, ' ')
    record(
      'the card names the two pins',
      /Budapest\s*[–-]\s*Bilbao|Bilbao\s*[–-]\s*Budapest/.test(text),
      `"${text.slice(0, 80)}"`,
    )
    record('the card has no Delete or Disconnect', !/delete|disconnect/i.test(text))
    await shot(page, 'connection-card')
    await card.getByRole('button', { name: /Transport/ }).click()
    await shot(page, 'connection-transport')
    await page.getByRole('radio', { name: /Bus/ }).click()
    const saved = await until(
      async () =>
        (await connectionState(page)).find((c) => c.id.startsWith('c1c1c1c1-0000-4000-8000-000000000001'))
          ?.transport === 'BUS',
    )
    record('choosing Bus saves it at once', !!saved)
    record('the card closes after choosing', await noDialog(page))
    await page.mouse.click(mid.x, mid.y, { button: 'right' })
    const menu = page.getByRole('menu')
    await menu.waitFor({ timeout: 8000 })
    const items = (await menu.innerText()).replace(/\s+/g, ' ')
    record(
      'the context menu of a connection has Transport and Delete connection',
      /Transport/.test(items) && /Delete connection/.test(items),
      `"${items.slice(0, 80)}"`,
    )
    await shot(page, 'connection-menu')
    await page.context().close()
  },

  async selected() {
    const page = await open(`/p/${IDS.orange}`)
    await rendered(page)
    // an isolated pin, and one whose name collides with its neighbours (Arenys, between Cadaques and Barcelona)
    for (const [name, [lat, lon]] of [
      ['budapest', BUDAPEST],
      ['arenys', ARENYS],
    ]) {
      await page.evaluate(([la, lo]) => window.__pinmapMap.jumpTo({ center: [lo, la], zoom: 8 }), [lat, lon])
      await rendered(page)
      await clickFlag(page, lat, lon)
      const rendersName = await until(
        async () => {
          const names = await page.evaluate(() =>
            window.__pinmapMap.queryRenderedFeatures({ layers: ['pins-selected'] }).map((f) => f.properties.name),
          )
          return names.length === 1 && names[0].toLowerCase().startsWith(name) ? names : false
        },
        { timeout: 20000 },
      )
      record(
        `selecting ${name}: the always-visible name layer holds that pin`,
        !!rendersName,
        `rendered: ${rendersName}`,
      )
      await shot(page, `selected-${name}`)
      const g = await at(page, lat, lon)
      await page.mouse.click(g.x - 400, g.y + 60) // elsewhere: clears the selection
      await until(
        async () =>
          (await page.evaluate(
            () => window.__pinmapMap.queryRenderedFeatures({ layers: ['pins-selected'] }).length,
          )) === 0,
      )
    }
    await page.context().close()
  },

  async colour() {
    const page = await open(`/p/${IDS.orange}`)
    await rendered(page)
    record(
      'orange project: thread is orange',
      (await paint(page, 'thread')) === '#f57c00',
      `${await paint(page, 'thread')}`,
    )
    await page.locator(`a[href="/p/${IDS.amber}"]`).first().click()
    await page.waitForURL(new RegExp(IDS.amber))
    await rendered(page)
    const amber = await paint(page, 'thread')
    record('amber project opened from the navigation: thread is amber', amber === '#9a7b00', `${amber}`)
    await shot(page, 'colour-amber')
    await page.locator(`a[href="/p/${IDS.orange}"]`).first().click()
    await page.waitForURL(new RegExp(IDS.orange))
    await rendered(page)
    const total = (await state(page)).projects.find((p) => p.id === IDS.orange).pinCount
    const fitted = await until(
      async () =>
        (await page.evaluate(() => window.__pinmapMap.queryRenderedFeatures({ layers: ['flags'] }).length)) === total,
      { timeout: 20000 },
    )
    record('switching to another project fits the map to its pins', !!fitted, `${total} flags`)
    const back = await paint(page, 'thread')
    record('back to the orange project: thread is orange again', back === '#f57c00', `${back}`)
    await shot(page, 'colour-orange')
    await page
      .getByRole('button', { name: /Project menu|Actions/ })
      .first()
      .click()
    const colourItem = page.getByRole('button', { name: /Colour/ })
    record('the project menu names the colour in words', /Orange/.test(await colourItem.innerText()))
    await colourItem.click()
    await page.getByRole('dialog').getByRole('radio', { name: /teal/i }).click()
    const teal = await until(async () => (await paint(page, 'thread')) === '#00838f')
    record('changing the colour recolours the thread at once', !!teal, `${await paint(page, 'thread')}`)
    await shot(page, 'colour-teal')
    await page.context().close()
  },

  async colourDark() {
    // the owner's page follows a dark theme: the dot beside the name used another shade than the thread on the map
    const rgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`
    const page = await open(`/p/${IDS.amber}`, { scheme: 'dark' })
    await rendered(page)
    const thread = await paint(page, 'thread')
    const dots = await page.evaluate(
      (id) =>
        [
          ...document.querySelectorAll(`a[href="/p/${id}"] span[aria-hidden="true"]`),
          ...document.querySelectorAll('h1 span[aria-hidden="true"]'),
        ].map((el) => getComputedStyle(el).backgroundColor),
      IDS.amber,
    )
    const want = rgb(thread)
    const shown = dots.filter((d) => d !== 'rgba(0, 0, 0, 0)')
    record(
      'dark theme: the dots beside an amber project have the colour of its thread',
      shown.length >= 2 && shown.every((d) => d === want),
      `thread ${thread} = ${want}; dots: ${shown.join(' | ')}`,
    )
    await shot(page, 'colour-dark')
    await page.context().close()
  },

  // ---- the fixes of the UI/UX review ----

  async phoneMenu() {
    for (const [label, size] of [
      ['p360', PHONE],
      ['p390', PHONE_BIG],
    ]) {
      const page = await open('/', { size, touch: true })
      await page.getByRole('button', { name: 'Menu' }).click()
      const settings = page.getByRole('button', { name: 'Settings' })
      await settings.waitFor()
      const panel = await box(settings.locator('xpath=..'))
      record(
        `${label}: the account menu is inside the screen`,
        panel.left >= 0 && panel.right <= size.width,
        `x ${Math.round(panel.left)}..${Math.round(panel.right)} of ${size.width}`,
      )
      const first = await box(settings)
      record(`${label}: the first item is not cut off on the left`, first.left >= 0)
      await shot(page, `${label}-list-menu`)
      await page.context().close()
    }
    const dark = await open('/', { size: PHONE, touch: true, scheme: 'dark' })
    await dark.getByRole('button', { name: 'Menu' }).click()
    await dark.getByRole('button', { name: 'Settings' }).waitFor()
    await shot(dark, 'p360-list-menu-dark')
    await dark.context().close()
  },

  async phoneProject() {
    const page = await open(`/p/${IDS.orange}`, { size: PHONE, touch: true })
    await rendered(page)
    const attribution = page.locator('.maplibregl-ctrl-attrib')
    const text = (await attribution.innerText()).replace(/\s+/g, ' ')
    record('the credits are text on the phone', /OpenStreetMap/.test(text) && /GeoNames/.test(text), `"${text}"`)
    const a = await box(attribution)
    const add = await box(page.getByRole('button', { name: '+ Add pin' }))
    record(
      'the Add pin button does not cover the credits',
      !overlaps(a, add),
      `credits y ${Math.round(a.top)}..${Math.round(a.bottom)}, button y ${Math.round(add.top)}..${Math.round(add.bottom)}`,
    )
    record('the credits are inside the screen', a.left >= 0 && a.right <= PHONE.width && a.bottom <= PHONE.height)
    const zoomIn = await box(page.locator('.maplibregl-ctrl-zoom-in'))
    record(
      'the zoom buttons are at least 44 px',
      zoomIn.width >= 44 && zoomIn.height >= 44,
      `${zoomIn.width}x${zoomIn.height}`,
    )
    for (const name of ['Project menu', 'Menu', 'Fit to project', '+ Add pin']) {
      const b = await box(page.getByRole('button', { name }).first())
      record(
        `touch target of "${name}" is at least 44 px`,
        b.width >= 43.5 && b.height >= 43.5,
        `${b.width}x${b.height}`,
      )
    }
    const link = await box(attribution.locator('a').first())
    record(
      'an attribution link has a target 44 px high',
      await attribution
        .locator('a')
        .first()
        .evaluate((el) => {
          const after = getComputedStyle(el, '::after')
          return parseFloat(after.height) >= 44 || parseFloat(getComputedStyle(el).height) + 28 >= 44
        }),
      `link ${Math.round(link.height)} px high plus its reach`,
    )
    const label = await page.locator('.maplibregl-ctrl-zoom-in').getAttribute('aria-label')
    record('the zoom button has a name', /Zoom in/.test(label ?? ''), `"${label}"`)
    await shot(page, 'p360-project')
    await page.context().close()
  },

  async nearbyList() {
    for (const [label, size] of [
      ['p360', PHONE],
      ['p390', PHONE_BIG],
    ]) {
      const page = await open(`/p/${IDS.orange}`, { size, touch: true })
      await rendered(page)
      await page.evaluate(() => window.__pinmapMap.jumpTo({ center: [-3.7038, 40.4168], zoom: 7 }))
      await rendered(page)
      const g = await at(page, 40.4168, -3.7038)
      await page.mouse.click(g.x, g.y)
      await page.getByRole('button', { name: 'Add pin here' }).click()
      const use = page.getByRole('button', { name: 'Use this point' })
      await use.waitFor()
      const cities = page.getByRole('dialog').getByRole('button', { name: /\(\d+(\.\d)? km\)|\(< 1 km\)/ })
      await until(async () => (await cities.count()) > 0, { timeout: 15000 })
      const useBox = await box(use)
      record(
        `${label}: "Use this point" is on the screen with the cities listed`,
        useBox.bottom <= size.height,
        `y ${Math.round(useBox.top)}..${Math.round(useBox.bottom)} of ${size.height}`,
      )
      record(`${label}: at most three cities are listed`, (await cities.count()) <= 3, `${await cities.count()} cities`)
      const more = page.getByRole('button', { name: /more cities/ })
      record(`${label}: a control shows the other cities`, (await more.count()) === 1)
      const lastCity = await box(cities.last())
      record(
        `${label}: the three cities fit without scrolling`,
        lastCity.bottom <= size.height,
        `last city bottom ${Math.round(lastCity.bottom)}`,
      )
      const keyboard = await page
        .getByRole('searchbox', { name: 'Search city' })
        .evaluate((el) => el === document.activeElement)
      record(`${label}: the search field does not take the cursor (no keyboard over the list)`, !keyboard)
      await shot(page, `${label}-sheet-madrid`)
      await page.context().close()
    }
    // a point in the open sea: no city, the point is the only choice and the form says so
    const sea = await open(`/p/${IDS.orange}`, { size: PHONE, touch: true })
    await rendered(sea)
    await sea.evaluate(() => window.__pinmapMap.jumpTo({ center: [-30, 35], zoom: 4 }))
    await rendered(sea)
    const s = await at(sea, 35, -30)
    await sea.mouse.click(s.x, s.y)
    await sea.getByRole('button', { name: 'Add pin here' }).click()
    record(
      'open sea: the form says there is no city near',
      !!(await sea
        .getByText('There is no city near this point.')
        .waitFor({ timeout: 15000 })
        .then(
          () => true,
          () => false,
        )),
    )
    await shot(sea, 'p360-sheet-sea')
    await sea.context().close()
  },

  async confirmDialogs() {
    // the widgets AccountDataSection has no outer margin: the settings sections must still be spaced alike
    const page = await open('/settings')
    await page.getByRole('button', { name: 'Delete account' }).waitFor()
    await page.getByRole('heading', { name: 'About' }).waitFor()
    const gap = await page.evaluate(() => {
      const del = [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === 'Delete account')
      const about = [...document.querySelectorAll('h2')].find((h) => h.textContent?.trim() === 'About')
      return about.getBoundingClientRect().top - del.getBoundingClientRect().bottom
    })
    record('the account data block is spaced from the next section', gap >= 30, `${Math.round(gap)}px`)
    await page.context().close()
    for (const [label, size, scheme] of [
      ['p360', PHONE, 'light'],
      ['p360-dark', PHONE, 'dark'],
    ]) {
      const phone = await open('/settings', { size, touch: true, scheme })
      await phone.getByRole('button', { name: 'Delete account' }).click()
      await phone.getByRole('dialog').waitFor()
      const box = await phone.getByRole('dialog').boundingBox()
      record(
        `${label}: the confirmation is a bottom sheet inside the screen`,
        !!box && box.x >= 0 && box.x + box.width <= size.width + 1 && box.y + box.height >= size.height - 2,
        JSON.stringify(box),
      )
      await shot(phone, `confirm-account-${label}`)
      await phone.context().close()
    }
    const proj = await open(`/p/${IDS.orange}`, { size: PHONE, touch: true })
    await proj.getByRole('button', { name: 'Project menu' }).click()
    await proj.getByRole('button', { name: 'Delete project' }).click()
    await proj.getByRole('dialog').waitFor()
    await shot(proj, 'confirm-project-p360')
    await proj.context().close()
  },

  async danger() {
    const rgb = (el) => getComputedStyle(el).color
    const page = await open('/settings')
    const danger = await page.getByRole('button', { name: 'Delete account' }).evaluate(rgb)
    const normal = await page.getByRole('button', { name: 'Export my data' }).evaluate(rgb)
    record('Delete account is in the danger colour', danger === 'rgb(192, 32, 26)', danger)
    record('Export my data is not', normal !== danger, normal)
    record(
      'the settings screen links to the source code',
      (await page.getByRole('link', { name: /javanix-pinmap/ }).getAttribute('href')) ===
        'https://github.com/davydov-vyacheslav/javanix-pinmap',
    )
    await shot(page, 'settings')
    await page.getByRole('button', { name: 'Delete account' }).click()
    const dialog = page.getByRole('dialog')
    record(
      'the account confirmation names the action and suggests the export',
      (await dialog.getByRole('button', { name: 'Delete account' }).count()) === 1 &&
        /export it first/.test(await dialog.innerText()),
    )
    await shot(page, 'confirm-account-desktop')
    await page.keyboard.press('Escape')
    record(
      'Escape closes the confirmation and focus goes back',
      (await noDialog(page)) &&
        (await page.getByRole('button', { name: 'Delete account' }).evaluate((el) => el === document.activeElement)),
    )
    await page.context().close()
    const menu = await open(`/p/${IDS.orange}`)
    await rendered(menu)
    await menu.getByRole('button', { name: 'Project menu' }).click()
    const projectDanger = await menu.getByRole('button', { name: 'Delete project' }).evaluate(rgb)
    record('Delete project is in the danger colour', projectDanger === 'rgb(192, 32, 26)', projectDanger)
    await shot(menu, 'project-menu')
    await menu.context().close()
  },

  async emptyProject() {
    const page = await open(`/p/${IDS.empty}`, { size: PHONE, touch: true })
    await rendered(page)
    record(
      'an empty project tells how to start',
      (await page.getByText(/Tap the map or press "Add pin"/).count()) === 1,
    )
    record('Fit to project is disabled for it', await page.getByRole('button', { name: 'Fit to project' }).isDisabled())
    await shot(page, 'p360-empty-project')
    await page.context().close()
  },

  async longWord() {
    for (const [label, size] of [
      ['p360', PHONE],
      ['desktop', DESKTOP],
    ]) {
      const page = await open('/', { size, touch: label === 'p360' })
      await page.getByText('x'.repeat(70)).first().waitFor()
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      record(`${label}: a 70 character name does not widen the page`, wide <= 0, `${wide} px too wide`)
      await shot(page, `${label}-long-list`)
      await page.context().close()
    }
  },

  async camera() {
    const page = await open(`/p/${IDS.amber}`)
    await rendered(page)
    await page.getByRole('button', { name: '+ Add pin' }).click()
    await page.getByRole('searchbox', { name: 'Search city' }).fill('Bilb')
    await page
      .getByRole('button', { name: /Bilbao/ })
      .first()
      .click()
    const visible = await until(
      async () =>
        page.evaluate(() => {
          const m = window.__pinmapMap
          const p = m.project([-2.9253, 43.2627])
          const c = m.getContainer()
          return p.x >= 0 && p.x <= c.clientWidth && p.y >= 0 && p.y <= c.clientHeight
        }),
      { timeout: 20000 },
    )
    record('a pin added far from the view is brought into view', !!visible)
    await shot(page, 'camera-bilbao')
    await page.context().close()
  },

  async handleEdge() {
    const page = await open(`/p/${IDS.amber}`, { size: PHONE, touch: true })
    await rendered(page)
    // Vilnius at 20 px from the right edge of the map
    await page.evaluate(() => {
      const m = window.__pinmapMap
      m.jumpTo({ center: [25.2797, 54.6872], zoom: 7 })
      const p = m.project([25.2797, 54.6872])
      const c = m.getContainer()
      // the camera moves left so that the pin stands 20 px from the right edge of the map
      m.jumpTo({ center: m.unproject([p.x - (c.clientWidth - 20 - p.x), p.y]) })
    })
    await rendered(page)
    // the flag is cut off by the edge: press its pole, once its flag is on the screen (drawn after the tiles under it)
    const handle = page.getByTestId('connect-handle')
    await until(
      () =>
        page.evaluate(() =>
          window.__pinmapMap.queryRenderedFeatures({ layers: ['flags'] }).some((f) => f.properties.name === 'Vilnius'),
        ),
      { timeout: 20000 },
    )
    const shownHandle = await until(
      async () => {
        await clickFlag(page, 54.6872, 25.2797, 0, -14)
        return handle.isVisible()
      },
      { timeout: 20000, step: 800 },
    )
    record('the pin at the edge is selected and shows its handle', shownHandle)
    const ok = await until(async () => {
      const h = await box(handle)
      const m = await box(page.locator('.maplibregl-canvas'))
      return h.width > 0 && h.left >= m.left && h.right <= m.right ? h : false
    })
    record(
      'the handle of a flag at the right edge stays on the map',
      !!ok,
      ok ? `x ${Math.round(ok.left)}..${Math.round(ok.right)}` : 'outside',
    )
    await shot(page, 'p360-handle-edge')
    await page.context().close()
  },

  async connectTo() {
    const page = await open(`/p/${IDS.orange}`)
    await rendered(page)
    // zoomed out enough to see Bilbao and Cadaques: they are far apart, so each flag is its own target
    await page.evaluate(() => window.__pinmapMap.jumpTo({ center: [0.2, 42.6], zoom: 6 }))
    await rendered(page)
    const g = await at(page, ...CADAQUES)
    await page.mouse.click(g.x + 12, g.y - 28, { button: 'right' })
    const entry = page.getByRole('menuitem', { name: 'Connect to…' })
    const offered = await entry.waitFor({ timeout: 8000 }).then(
      () => true,
      () => false,
    )
    record('the menu of a pin offers "Connect to…"', offered)
    if (!offered) {
      await shot(page, 'connect-to-missing')
      return page.context().close()
    }
    await entry.click()
    const banner = await page
      .getByText(/Choose the pin to connect "Cadaqués" to\./)
      .waitFor({ timeout: 5000 })
      .then(
        () => true,
        () => false,
      )
    record('after "Connect to…" the banner asks for the other pin', banner)
    await shot(page, 'connect-to-banner')
    await clickFlag(page, ...BILBAO)
    await page
      .getByRole('dialog', { name: /Cadaqués – Bilbao/ })
      .getByRole('button', { name: 'Car' })
      .click()
    const made = await until(async () =>
      (await connectionState(page)).some(
        (c) => /a6a6a6a6/.test(c.pinAId + c.pinBId) && /a2a2a2a2/.test(c.pinAId + c.pinBId) && c.transport === 'CAR',
      ),
    )
    record('pressing the other pin and choosing Car makes the connection', !!made)
    // Escape cancels
    const p = await at(page, ...ARENYS)
    await page.mouse.click(p.x + 12, p.y - 28, { button: 'right' })
    await page.getByRole('menuitem', { name: 'Connect to…' }).click()
    await page.keyboard.press('Escape')
    record('Escape ends the choice of the other pin', (await page.getByText(/Choose the pin to connect/).count()) === 0)
    await page.context().close()
  },

  async undo() {
    const page = await open(`/p/${IDS.orange}`)
    await rendered(page)
    const a = await at(page, ...BUDAPEST)
    const b = await at(page, ...BILBAO)
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    await page.mouse.click(mid.x, mid.y, { button: 'right' })
    await page.getByRole('menuitem', { name: 'Delete connection' }).click()
    await until(async () => (await connectionState(page)).length === 4)
    const undo = page.getByRole('button', { name: 'Undo' })
    record(
      'after deleting a connection Undo is offered',
      await undo.waitFor({ timeout: 5000 }).then(
        () => true,
        () => false,
      ),
    )
    await shot(page, 'undo-toast')
    await undo.click()
    const back = await until(async () =>
      (await connectionState(page)).some(
        (c) => c.id.startsWith('c1c1c1c1-0000-4000-8000-000000000001') && c.transport === 'PLANE',
      ),
    )
    record('Undo puts the connection back with the same id and mode', !!back)
    await page.context().close()
  },

  async keys() {
    const page = await open(`/p/${IDS.orange}`)
    await rendered(page)
    await page.evaluate(() => window.__pinmapMap.jumpTo({ center: [19.04, 47.5], zoom: 6 }))
    await rendered(page)
    await clickFlag(page, ...BUDAPEST)
    await page.keyboard.press('Delete')
    record(
      'Delete on a connecting pin says why',
      !!(await page
        .getByText(/Remove its connections until at most one is left/)
        .waitFor({ timeout: 5000 })
        .then(
          () => true,
          () => false,
        )),
    )
    record('and deletes nothing', (await state(page)).projects.find((p) => p.id === IDS.orange).pinCount === 6)
    await page.context().close()
  },

  async emptyTap() {
    const page = await open(`/p/${IDS.orange}`)
    await rendered(page)
    await page.evaluate(() => window.__pinmapMap.jumpTo({ center: [19.04, 47.5], zoom: 6 }))
    await rendered(page)
    await clickFlag(page, ...BUDAPEST)
    const g = await at(page, ...BUDAPEST)
    await page.mouse.click(g.x + 250, g.y - 120)
    record(
      'a press on empty ground first clears the selection, with no chip',
      (await page.getByRole('button', { name: 'Add pin here' }).count()) === 0,
    )
    // not as a double press: the map would zoom
    await sleep(800)
    await page.mouse.click(g.x + 300, g.y - 100)
    record(
      'the next press shows the chip',
      !!(await page
        .getByRole('button', { name: 'Add pin here' })
        .waitFor({ timeout: 4000 })
        .then(
          () => true,
          () => false,
        )),
    )
    await page.context().close()
  },

  async sessionEnded() {
    const page = await open('/')
    await page.getByRole('heading', { name: 'Projects' }).waitFor()
    await page.request.get(`${url}/__expire`)
    // the next request of the signed-in user (a new project) is answered with 401
    await page.getByRole('button', { name: 'New project' }).first().click()
    await page.getByRole('dialog').getByRole('textbox').fill('Late')
    await page.getByRole('dialog').getByRole('button', { name: 'Create' }).click()
    const said = await page
      .getByRole('alert')
      .filter({ hasText: 'Your session has ended' })
      .waitFor({ timeout: 10000 })
      .then(
        () => true,
        () => false,
      )
    record('the sign-in screen says that the session has ended', said)
    await shot(page, 'session-ended')
    await page.context().close()
  },

  async lazyMap() {
    const page = await open('/settings')
    await page.getByRole('heading', { name: 'Settings' }).waitFor()
    await sleep(1500)
    const early = page.requests.filter((u) => /MapView|maplibre-gl-worker/.test(u))
    record('the settings screen does not download the map code', early.length === 0, early.join(' '))
    await page.goto(`${url}/p/${IDS.orange}`)
    await rendered(page)
    const later = page.requests.filter((u) => /MapView/.test(u))
    record('opening a project downloads it', later.length >= 1)
    await page.context().close()
  },

  async russian() {
    await reset()
    await fetch(`${url}/__locale/ru`)
    const context = await browser.newContext({ viewport: DESKTOP })
    const page = await context.newPage()
    await page.goto(`${url}/p/${IDS.orange}`, { waitUntil: 'load' })
    await rendered(page)
    const label = await page.locator('.maplibregl-ctrl-zoom-in').getAttribute('aria-label')
    record('the zoom buttons are named in Russian', label === 'Увеличить', `"${label}"`)
    const style = await page.evaluate(() => JSON.stringify(window.__pinmapMap.getStyle().layers))
    record('the map labels ask for Russian names', style.includes('name:ru'))
    await shot(page, 'russian')
    await page.context().close()
  },

  async sharedBadge() {
    await reset()
    const page = await open('/')
    // the side navigation has an entry with the same link: the card is the one inside the main area
    const list = page.getByRole('main')
    const card = list.locator(`li:has(a[href="/p/${IDS.orange}"])`)
    await card.waitFor()
    const badge = () => card.getByText('Shared', { exact: true })
    record('a private project has no Shared badge', (await badge().count()) === 0)
    const actions = card.getByRole('button', { name: /Project actions/ })
    const openShare = async () => {
      await actions.click()
      await page.getByRole('button', { name: 'Share', exact: true }).click()
    }
    await openShare()
    await page.getByRole('button', { name: 'Create link' }).click()
    await page.getByRole('button', { name: 'Copy' }).waitFor()
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
    record(
      'creating the link shows the badge in the list at once',
      !!(await until(async () => (await badge().count()) === 1)),
    )
    record(
      'the badge is text, so it is not colour alone',
      ((await badge().first().textContent()) ?? '').trim() === 'Shared',
    )
    const sidebar = page.getByRole('link', { name: /Trip · Shared/ })
    record('the side navigation says Shared in words too', (await sidebar.count()) === 1)
    record(
      'the other project is unchanged',
      (await list.locator(`li:has(a[href="/p/${IDS.amber}"])`).getByText('Shared', { exact: true }).count()) === 0,
    )
    await shot(page, 'shared-badge')
    await openShare()
    await page.getByRole('button', { name: 'Stop sharing' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Stop sharing' }).click()
    await page.getByRole('button', { name: 'Create link' }).waitFor()
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click()
    record('stopping the link removes the badge at once', !!(await until(async () => (await badge().count()) === 0)))
    record(
      'the side navigation drops the word too',
      !!(await until(async () => (await page.getByRole('link', { name: /Trip · Shared/ }).count()) === 0)),
    )
    const stored = (await state(page)).projects.find((p) => p.id === IDS.orange)
    record('the server state agrees', stored.shared === false)
    await page.context().close()
  },

  async tabOrder() {
    const page = await open(`/p/${IDS.orange}`, { size: PHONE, touch: true })
    await rendered(page)
    const order = []
    for (let i = 0; i < 6; i++) {
      await page.keyboard.press('Tab')
      order.push(
        await page.evaluate(
          () =>
            document.activeElement?.getAttribute('aria-label') ??
            document.activeElement?.textContent?.trim()?.slice(0, 20) ??
            '',
        ),
      )
    }
    const firstMap = order.findIndex((n) => /Zoom|Map|Карта/.test(n))
    const firstBar = order.findIndex((n) => /Projects|Fit|Project menu|Menu/.test(n))
    record(
      'the top bar comes before the map in the tab order',
      firstBar >= 0 && (firstMap < 0 || firstBar < firstMap),
      order.join(' > '),
    )
    await page.context().close()
  },
}

const wanted = process.argv.slice(2)
for (const [name, run] of Object.entries(scenarios)) {
  if (wanted.length && !wanted.includes(name)) continue
  console.log(`--- ${name}`)
  try {
    await run()
  } catch (error) {
    record(`${name}: finished without an exception`, false, String(error).split('\n')[0].slice(0, 220))
  }
}
await browser.close()
server.close()
const failed = results.filter((r) => !r.ok).length
console.log(`\n${results.length - failed} passed, ${failed} failed`)
process.exit(failed ? 1 : 0)
