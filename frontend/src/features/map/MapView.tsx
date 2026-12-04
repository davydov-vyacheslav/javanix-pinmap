import {
  AttributionControl,
  Map,
  NavigationControl,
  Popup,
  addProtocol,
  setWorkerUrl,
  type GeoJSONSource,
} from 'maplibre-gl'
// MapLibre 6 starts its module worker from a file next to its own module. The production bundle has no such file,
// so Vite emits the worker as an asset and MapLibre is told where it is.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { Protocol } from 'pmtiles'
import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from 'react'
import { useLocale, useT } from '../../i18n'
import { DEFAULT_RADIUS_KM, findCitiesNearby, type NearbyCity } from './geoQueries'
import { handlePlacement } from './handlePlacement'
import { createLongPress } from './longPress'
import { FLAG_IMAGE, FLAG_POLE_X, registerImages } from './mapImages'
import {
  boundsOf,
  iconCollection,
  pinCollection,
  threadCollection,
  type DragState,
  type MapConnection,
  type MapPin,
} from './mapData'
import { buildStyle } from './mapStyle'
import { shade, type ProjectColor } from './palette'
import { buildPopup } from './popupContent'

// Lets MapLibre read tiles from a single .pmtiles file with HTTP range requests.
addProtocol('pmtiles', new Protocol().tile)
setWorkerUrl(workerUrl)

const THREAD_CASING = 'thread-casing'
const THREAD = 'thread'
const THREAD_HIT = 'thread-hit'
const RUBBER = 'rubber'
const VALID_RING = 'pins-valid'
const ICONS = 'leg-icons'
const FLAGS = 'flags'
/** The selected flag again, on top of all others, with its name drawn whatever collides with it. */
const PINS_SELECTED = 'pins-selected'
const EMPTY = { type: 'FeatureCollection', features: [] } as const
/** A click this soon after a long press is the end of that press, not a tap. */
const CLICK_AFTER_LONG_PRESS_MS = 700

export interface Point {
  x: number
  y: number
}

interface Props {
  pins?: MapPin[]
  connections?: MapConnection[]
  /** The colour of the project: its flags and threads. */
  color?: ProjectColor
  selectedPinId?: string | null
  /** The id of the connection that is selected. */
  selectedConnectionId?: string | null
  /** Changing this value fits the map to the pins again. */
  fitKey?: number
  /** The owner edits: the selected flag has a handle to drag a thread from, and menus open. A viewer only looks. */
  editable?: boolean
  /** The pins a thread dragged from this pin may end on. */
  targetsFor?: (fromId: string) => ReadonlySet<string>
  /** The pin that a connection is being made from by taps ("Connect to…"): the others that can take it are highlighted. */
  connectFromId?: string | null
  /** A press on something else than a pin that can take the connection ends the choice of the other end. */
  onConnectCancel?: () => void
  /** A pin that was just added and has to come into view (the camera eases to it when it is outside the map). */
  revealPinId?: string | null
  onRevealed?: () => void
  /** A press on a pin, where it was on the map. */
  onPinClick?: (id: string, at: Point) => void
  onLegClick?: (connectionId: string, at: Point) => void
  /** A tap on an empty place: where it is on the map and on the screen (relative to the map container). */
  onMapClick?: (lat: number, lon: number, at: { x: number; y: number; width: number; height: number }) => void
  /** The map starts moving (pan, zoom, fit): a pending tap no longer points at the same place. */
  onMoveStart?: () => void
  /** A thread was dragged from a pin and released on another one that accepts it. */
  onConnect?: (fromId: string, toId: string, at: Point) => void
  /** Right click or long press on a pin or on a connection. */
  onPinMenu?: (id: string, at: Point) => void
  onLegMenu?: (connectionId: string, at: Point) => void
  /** The anonymous map: a tap on an empty place lists the cities near it. */
  nearbyPopup?: boolean
  className?: string
}

/** The names MapLibre gives its controls, in the language of the app. */
const controlLabels = (t: (key: 'map.zoomIn' | 'map.zoomOut' | 'map.attributionToggle') => string) => ({
  'NavigationControl.ZoomIn': t('map.zoomIn'),
  'NavigationControl.ZoomOut': t('map.zoomOut'),
  'AttributionControl.ToggleAttribution': t('map.attributionToggle'),
})

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

export function MapView({
  pins = [],
  connections = [],
  color = 'blue',
  selectedPinId,
  selectedConnectionId,
  fitKey = 0,
  editable = false,
  targetsFor,
  connectFromId = null,
  onConnectCancel,
  revealPinId = null,
  onRevealed,
  onPinClick,
  onLegClick,
  onMapClick,
  onMoveStart,
  onConnect,
  onPinMenu,
  onLegMenu,
  nearbyPopup = false,
  className,
}: Props) {
  const t = useT()
  const locale = useLocale()
  const container = useRef<HTMLDivElement>(null)
  const handle = useRef<HTMLDivElement>(null)
  const mapRef = useRef<Map | null>(null)
  const ready = useRef(false)
  const drag = useRef<{ fromId: string; pointerId: number; state: DragState } | null>(null)
  // the handlers and data change on every render; the map is created once and reads the latest through this ref
  const latest = useRef({
    pins,
    connections,
    color,
    selectedPinId,
    selectedConnectionId,
    editable,
    targetsFor,
    connectFromId,
    onConnectCancel,
    onRevealed,
    onPinClick,
    onLegClick,
    onMapClick,
    onMoveStart,
    onConnect,
    onPinMenu,
    onLegMenu,
    nearbyPopup,
    locale,
    t,
  })
  latest.current = {
    pins,
    connections,
    color,
    selectedPinId,
    selectedConnectionId,
    editable,
    targetsFor,
    connectFromId,
    onConnectCancel,
    onRevealed,
    onPinClick,
    onLegClick,
    onMapClick,
    onMoveStart,
    onConnect,
    onPinMenu,
    onLegMenu,
    nearbyPopup,
    locale,
    t,
  }

  useEffect(() => {
    const element = container.current!
    const labels = latest.current.t
    const map = new Map({
      container: element,
      style: buildStyle(window.location.origin, latest.current.locale),
      // the attribution is a control of our own below (always written out, never collapsed behind an icon)
      attributionControl: false,
      locale: controlLabels(labels),
      center: [10, 30],
      zoom: 2,
      minZoom: 1,
      maxZoom: 11, // the archive ends at zoom 8; MapLibre scales the last level beyond it
    })
    mapRef.current = map
    // the browser harness (frontend/e2e) reads the map; the flag is never set for the image
    if (import.meta.env.VITE_E2E) (window as unknown as { __pinmapMap?: Map }).__pinmapMap = map
    map.addControl(new NavigationControl({ showCompass: false }), 'top-right')
    // the credits stay readable text on every screen size (ODbL); the screen keeps clear of them (see ProjectView)
    map.addControl(new AttributionControl({ compact: false }), 'bottom-left')

    map.on('load', () => {
      const hex = shade(latest.current.color)
      registerImages(map, hex)
      for (const id of ['threads', 'icons', 'pins', 'rubber'])
        map.addSource(id, { type: 'geojson', data: EMPTY as never })
      const round = { 'line-cap': 'round', 'line-join': 'round' } as const
      // the thread of the project: one colour, solid, with a thin white edge so it reads over any map colour
      map.addLayer({
        id: THREAD_CASING,
        type: 'line',
        source: 'threads',
        layout: round,
        paint: { 'line-color': '#ffffff', 'line-opacity': 0.85, 'line-width': ['case', ['get', 'selected'], 8, 6] },
      })
      map.addLayer({
        id: THREAD,
        type: 'line',
        source: 'threads',
        layout: round,
        paint: { 'line-color': hex, 'line-width': ['case', ['get', 'selected'], 5, 3.5] },
      })
      map.addLayer({ id: THREAD_HIT, type: 'line', source: 'threads', paint: { 'line-width': 18, 'line-opacity': 0 } })
      map.addLayer({
        id: RUBBER,
        type: 'line',
        source: 'rubber',
        layout: round,
        paint: { 'line-color': hex, 'line-width': 3.5, 'line-opacity': 0.65, 'line-dasharray': [1.5, 1.5] },
      })
      map.addLayer({
        id: VALID_RING,
        type: 'circle',
        source: 'pins',
        filter: ['==', ['get', 'valid'], true],
        paint: {
          'circle-radius': 15,
          'circle-color': '#ffffff',
          'circle-opacity': 0.5,
          'circle-stroke-color': hex,
          'circle-stroke-width': ['case', ['get', 'hot'], 4, 2],
        },
      })
      map.addLayer({
        id: ICONS,
        type: 'symbol',
        source: 'icons',
        layout: {
          'icon-image': ['concat', 'mode-', ['get', 'transport']],
          'icon-size': 0.9,
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      })
      map.addLayer({
        id: FLAGS,
        type: 'symbol',
        source: 'pins',
        layout: {
          'icon-image': FLAG_IMAGE,
          'icon-anchor': 'bottom-left',
          'icon-offset': [-FLAG_POLE_X, 0],
          'icon-size': ['case', ['get', 'selected'], 1.3, 1],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          // the name hides where it would overlap another label; the flag never does
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Medium'],
          'text-size': 12,
          'text-anchor': 'top',
          'text-offset': [0, 0.4],
          'text-optional': true,
          'text-max-width': 9,
        },
        paint: {
          'icon-opacity': ['case', ['get', 'dim'], 0.35, 1],
          // the name of the selected pin is drawn by its own layer below
          'text-opacity': ['case', ['get', 'selected'], 0, ['case', ['get', 'dim'], 0.35, 1]],
          'text-color': '#1d2733',
          'text-halo-color': '#ffffff',
          'text-halo-width': 1.6,
        },
      })
      map.addLayer({
        id: PINS_SELECTED,
        type: 'symbol',
        source: 'pins',
        filter: ['==', ['get', 'selected'], true],
        layout: {
          'icon-image': FLAG_IMAGE,
          'icon-anchor': 'bottom-left',
          'icon-offset': [-FLAG_POLE_X, 0],
          'icon-size': 1.3,
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Medium'],
          'text-size': 14,
          'text-anchor': 'top',
          'text-offset': [0, 0.5],
          'text-max-width': 12,
          // never hidden by other labels: the selected pin always says what it is
          'text-optional': false,
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        },
        paint: { 'text-color': '#1d2733', 'text-halo-color': '#ffffff', 'text-halo-width': 2 },
      })
      ready.current = true
      push(map)
      fit(map)
      placeHandle()
    })

    const at = (x: number, y: number): Point => ({ x, y })
    const relative = (clientX: number, clientY: number): Point => {
      const box = element.getBoundingClientRect()
      return at(clientX - box.left, clientY - box.top)
    }
    const around = (p: Point, radius = 6): [[number, number], [number, number]] => [
      [p.x - radius, p.y - radius],
      [p.x + radius, p.y + radius],
    ]
    /** The pin or the connection at a point of the map, a pin first. */
    const hitAt = (p: Point): { kind: 'pin'; id: string } | { kind: 'leg'; connectionId: string } | null => {
      if (!ready.current) return null
      const pin = map.queryRenderedFeatures(around(p), { layers: [FLAGS] })[0]
      if (pin) return { kind: 'pin', id: String(pin.properties.id) }
      const leg = map.queryRenderedFeatures(around(p, 2), { layers: [THREAD_HIT, ICONS] })[0]
      if (leg) return { kind: 'leg', connectionId: String(leg.properties.connectionId) }
      return null
    }
    const openMenu = (p: Point): boolean => {
      const now = latest.current
      if (!now.editable) return false
      const hit = hitAt(p)
      if (!hit) return false
      if (hit.kind === 'pin') now.onPinMenu?.(hit.id, p)
      else now.onLegMenu?.(hit.connectionId, p)
      return true
    }

    let pending: AbortController | undefined
    let quietUntil = 0
    map.on('click', async (event) => {
      if (Date.now() < quietUntil) return
      const now = latest.current
      const hit = hitAt(event.point)
      if (now.connectFromId) {
        // choosing the other end of a connection: a pin that can take it connects, anything else ends the choice
        const from = now.connectFromId
        if (hit?.kind === 'pin') {
          if (hit.id !== from && now.targetsFor?.(from)?.has(hit.id))
            now.onConnect?.(from, hit.id, at(event.point.x, event.point.y))
          return
        }
        return now.onConnectCancel?.()
      }
      if (hit?.kind === 'pin') return now.onPinClick?.(hit.id, at(event.point.x, event.point.y))
      if (hit?.kind === 'leg') return now.onLegClick?.(hit.connectionId, at(event.point.x, event.point.y))
      const { lat, lng } = event.lngLat
      const box = map.getContainer()
      now.onMapClick?.(lat, lng, {
        x: event.point.x,
        y: event.point.y,
        width: box.clientWidth,
        height: box.clientHeight,
      })
      if (!now.nearbyPopup) return
      pending?.abort()
      pending = new AbortController()
      let nearby: NearbyCity[] | Error
      try {
        nearby = await findCitiesNearby(lat, lng, DEFAULT_RADIUS_KM, pending.signal)
      } catch (error) {
        if (pending.signal.aborted) return
        nearby = error instanceof Error ? error : new Error(String(error))
      }
      const r = String(DEFAULT_RADIUS_KM)
      new Popup({ maxWidth: '320px' })
        .setLngLat(event.lngLat)
        .setDOMContent(
          buildPopup(
            nearby,
            {
              title: now.t('map.nearbyTitle', { radius: r }),
              empty: now.t('map.nearbyNone', { radius: r }),
              failed: (reason) => now.t('map.nearbyFailed', { reason }),
            },
            now.locale,
          ),
        )
        .addTo(map)
    })
    map.on('movestart', () => latest.current.onMoveStart?.())
    map.on('move', placeHandle)
    for (const layer of [FLAGS, THREAD_HIT, ICONS]) {
      map.on('mouseenter', layer, () => (map.getCanvas().style.cursor = 'pointer'))
      map.on('mouseleave', layer, () => (map.getCanvas().style.cursor = ''))
    }

    // right click: the menu of what is under the pointer; elsewhere the browser keeps its own menu
    let lastLongPress = 0
    const onContextMenu = (event: MouseEvent) => {
      if (Date.now() - lastLongPress < 1000) return event.preventDefault()
      if (openMenu(relative(event.clientX, event.clientY))) event.preventDefault()
    }
    // a long press on a touch screen does the same
    const press = createLongPress({
      onLongPress: (x, y) => {
        if (!openMenu(at(x, y))) return
        lastLongPress = Date.now()
        quietUntil = lastLongPress + CLICK_AFTER_LONG_PRESS_MS
      },
    })
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== 'touch' || !event.isPrimary) return press.cancel()
      const p = relative(event.clientX, event.clientY)
      press.start(p.x, p.y)
    }
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== 'touch') return
      const p = relative(event.clientX, event.clientY)
      press.move(p.x, p.y)
    }
    element.addEventListener('contextmenu', onContextMenu)
    element.addEventListener('pointerdown', onPointerDown)
    element.addEventListener('pointermove', onPointerMove)
    element.addEventListener('pointerup', press.end)
    element.addEventListener('pointercancel', press.cancel)

    return () => {
      press.cancel()
      element.removeEventListener('contextmenu', onContextMenu)
      element.removeEventListener('pointerdown', onPointerDown)
      element.removeEventListener('pointermove', onPointerMove)
      element.removeEventListener('pointerup', press.end)
      element.removeEventListener('pointercancel', press.cancel)
      pending?.abort()
      ready.current = false
      mapRef.current = null
      map.remove()
    }
  }, [])

  function push(map: Map) {
    const now = latest.current
    const source = (id: string) => map.getSource(id) as GeoJSONSource | undefined
    // while a thread is dragged, or while the other end of a connection is being chosen, the pins that can take it are marked
    const choosing: DragState | undefined = now.connectFromId
      ? { targets: now.targetsFor?.(now.connectFromId) ?? new Set<string>(), hotId: null }
      : undefined
    source('pins')?.setData(pinCollection(now.pins, now.selectedPinId, drag.current?.state ?? choosing) as never)
    source('threads')?.setData(threadCollection(now.pins, now.connections, now.selectedConnectionId) as never)
    source('icons')?.setData(iconCollection(now.pins, now.connections) as never)
  }

  function fit(map: Map) {
    const box = boundsOf(latest.current.pins)
    if (!box) return
    const duration = reducedMotion() ? 0 : 600
    if (box[0][0] === box[1][0] && box[0][1] === box[1][1]) map.easeTo({ center: box[0], zoom: 6, duration })
    else map.fitBounds(box, { padding: 60, maxZoom: 8, duration })
  }

  /** Keeps the connect handle beside the selected flag, whatever the map does. */
  function placeHandle() {
    const map = mapRef.current
    const element = handle.current
    if (!map || !element) return
    const now = latest.current
    const pin = now.editable && !now.connectFromId ? now.pins.find((p) => p.id === now.selectedPinId) : undefined
    if (!pin) {
      element.style.display = 'none'
      return
    }
    const foot = map.project([pin.lon, pin.lat])
    const box = map.getContainer()
    // beside the flag, moved to the other side near an edge or where it would cover a neighbour
    const others = now.pins.filter((p) => p.id !== pin.id).map((p) => map.project([p.lon, p.lat]))
    const at = handlePlacement(foot, others, { width: box.clientWidth, height: box.clientHeight })
    element.style.display = 'flex'
    element.style.left = `${at.x}px`
    element.style.top = `${at.y}px`
  }

  useEffect(() => {
    if (mapRef.current && ready.current) push(mapRef.current)
    placeHandle()
  }, [pins, connections, selectedPinId, selectedConnectionId, editable, connectFromId])

  // a pin that has just been added comes into view: the camera eases to it when it is outside the map
  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready.current || !revealPinId) return
    const pin = pins.find((p) => p.id === revealPinId)
    if (!pin) return
    const p = map.project([pin.lon, pin.lat])
    const box = map.getContainer()
    const visible = p.x >= 24 && p.x <= box.clientWidth - 24 && p.y >= 64 && p.y <= box.clientHeight - 24
    if (!visible)
      map.easeTo({ center: [pin.lon, pin.lat], zoom: Math.max(map.getZoom(), 5), duration: reducedMotion() ? 0 : 600 })
    latest.current.onRevealed?.()
  }, [pins, revealPinId])

  // the names of the zoom buttons follow the language of the app when it changes while the map is open
  useEffect(() => {
    const element = container.current
    if (!element) return
    const names: [string, string][] = [
      ['.maplibregl-ctrl-zoom-in', t('map.zoomIn')],
      ['.maplibregl-ctrl-zoom-out', t('map.zoomOut')],
    ]
    for (const [selector, text] of names) {
      const button = element.querySelector(selector)
      button?.setAttribute('aria-label', text)
      button?.setAttribute('title', text)
    }
  }, [t])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !ready.current) return
    const hex = shade(color)
    registerImages(map, hex)
    map.setPaintProperty(THREAD, 'line-color', hex)
    map.setPaintProperty(RUBBER, 'line-color', hex)
    map.setPaintProperty(VALID_RING, 'circle-stroke-color', hex)
  }, [color])

  useEffect(() => {
    if (mapRef.current && ready.current) fit(mapRef.current)
  }, [fitKey])

  /** Dragging from the handle draws a thread that follows the pointer; the map does not pan because the handle holds the pointer. */
  function onHandleDown(event: ReactPointerEvent<HTMLDivElement>) {
    const map = mapRef.current
    const now = latest.current
    const from = now.pins.find((p) => p.id === now.selectedPinId)
    if (!map || !from || !now.editable || (event.pointerType === 'mouse' && event.button !== 0)) return
    event.preventDefault()
    const element = event.currentTarget
    element.setPointerCapture(event.pointerId)
    const targets = now.targetsFor?.(from.id) ?? new Set<string>()
    drag.current = { fromId: from.id, pointerId: event.pointerId, state: { targets, hotId: null } }
    push(map)

    const place = (e: PointerEvent) => {
      const box = container.current!.getBoundingClientRect()
      return { x: e.clientX - box.left, y: e.clientY - box.top }
    }
    const finish = (drop: { x: number; y: number } | null) => {
      const current = drag.current
      cleanup()
      if (drop && current?.state.hotId) latest.current.onConnect?.(current.fromId, current.state.hotId, drop)
    }
    const onMove = (e: PointerEvent) => {
      const current = drag.current
      if (!current || e.pointerId !== current.pointerId) return
      const p = place(e)
      const lngLat = map.unproject([p.x, p.y])
      ;(map.getSource('rubber') as GeoJSONSource | undefined)?.setData({
        type: 'Feature',
        properties: {},
        geometry: {
          type: 'LineString',
          coordinates: [
            [from.lon, from.lat],
            [lngLat.lng, lngLat.lat],
          ],
        },
      } as never)
      const hit = map
        .queryRenderedFeatures(
          [
            [p.x - 14, p.y - 14],
            [p.x + 14, p.y + 14],
          ],
          { layers: [FLAGS] },
        )
        .map((f) => String(f.properties.id))
        .find((id) => current.state.targets.has(id))
      const hotId = hit ?? null
      if (hotId !== current.state.hotId) {
        current.state = { ...current.state, hotId }
        push(map)
      }
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerId === drag.current?.pointerId) finish(place(e))
    }
    const onCancel = (e: PointerEvent) => {
      if (e.pointerId === drag.current?.pointerId) finish(null)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') finish(null)
    }
    const cleanup = () => {
      element.removeEventListener('pointermove', onMove)
      element.removeEventListener('pointerup', onUp)
      element.removeEventListener('pointercancel', onCancel)
      window.removeEventListener('keydown', onKey)
      if (element.hasPointerCapture(event.pointerId)) element.releasePointerCapture(event.pointerId)
      drag.current = null
      ;(map.getSource('rubber') as GeoJSONSource | undefined)?.setData(EMPTY as never)
      push(map)
    }
    element.addEventListener('pointermove', onMove)
    element.addEventListener('pointerup', onUp)
    element.addEventListener('pointercancel', onCancel)
    window.addEventListener('keydown', onKey)
  }

  const hex = shade(color)
  return (
    <div className={`relative ${className ?? 'h-full w-full'}`}>
      {/* maplibre-gl.css is not in a CSS layer and sets position:relative on .maplibregl-map, which beats the layered Tailwind
          utilities (absolute, inset-0) and left the container 0 px high: size it with width and height instead. */}
      <div ref={container} className="h-full w-full" role="application" aria-label={t('map.title')} />
      {editable && (
        <div
          ref={handle}
          aria-hidden="true"
          style={{ display: 'none', touchAction: 'none' }}
          className="absolute z-[5] -translate-x-1/2 -translate-y-1/2 cursor-crosshair items-center justify-center"
          onPointerDown={onHandleDown}
          data-testid="connect-handle"
          title={t('connect.handle')}
        >
          {/* a 44px hit area around a 28px disc */}
          <span className="flex h-11 w-11 items-center justify-center" style={{ touchAction: 'none' }}>
            <span
              className="flex h-7 w-7 items-center justify-center rounded-full border-2 bg-white shadow"
              style={{ borderColor: hex, color: hex }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </span>
        </div>
      )}
    </div>
  )
}
