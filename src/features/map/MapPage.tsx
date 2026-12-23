import { WindLayer } from "./WindLayer"
import { getRouteApi } from "@tanstack/react-router"
import { useCallback, useEffect, useRef, useState } from "react"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import "./map.css"
import { Crosshair, Wind, Layers, MapPin, Download, X, Minus, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { exportPins, kinds, readPins, storageKey, type Pin, type Kind } from "./pins"

type MapInfo = { bounds: L.LatLngBoundsLiteral; boundary: GeoJSON.Polygon }
type Photo = "drone" | "aerial"
type Terrain = "ground" | "surface" | "off"
const pinColors = { Feeder: "#166534", Blind: "#9a3412", Well: "#0369a1", Other: "#6b21a8" }
const photos = { drone: "Drone (Sep 2026)", aerial: "USDA aerial (May 2022)" }
const terrain = { off: "None", ground: "Ground", surface: "Surface" }
function fit(map: L.Map, info: MapInfo) {
  map.fitBounds(info.bounds, { padding: [12, Math.min(72, map.getSize().y / 8)], animate: false })
}

function Tiles({
  map,
  info,
  layer,
  opacity,
  onFailure,
}: {
  map: L.Map
  info: MapInfo
  layer: Photo | "context" | Exclude<Terrain, "off">
  opacity: number
  onFailure: () => void
}) {
  const current = useRef<L.TileLayer | null>(null)
  useEffect(() => {
    const base = layer === "drone" || layer === "aerial"
    const context = layer === "context"
    const tiles = L.tileLayer(`/api/map/${layer}/{z}/{x}/{y}.png`, {
      bounds: context ? undefined : L.latLngBounds(info.bounds).pad(layer === "aerial" ? 0.2 : 0),
      className: context ? "map-surroundings" : "",
      noWrap: true,
      minZoom: 14,
      maxZoom: 23,
      maxNativeZoom: context ? 17 : layer === "aerial" ? 18 : 22,
      zIndex: context ? 0 : base ? 1 : 2,
      updateWhenIdle: true,
      keepBuffer: 1,
    })
    current.current = tiles
    tiles.on("tileerror", onFailure).addTo(map)
    return () => {
      tiles.off("tileerror", onFailure)
      tiles.remove()
    }
  }, [map, info, layer, onFailure])
  useEffect(() => {
    current.current?.setOpacity(opacity)
  }, [opacity, layer])
  return null
}

function Pins({ map, pins, onSelect }: { map: L.Map; pins: Pin[]; onSelect: (p: Pin) => void }) {
  useEffect(() => {
    const group = L.layerGroup().addTo(map)
    for (const pin of pins) {
      const label = document.createElement("span")
      label.textContent = pin.name
      const marker = L.marker([pin.lat, pin.lng], {
        title: pin.name,
        alt: pin.name,
        icon: L.divIcon({
          className: "map-pin",
          iconSize: [28, 28],
          html: `<span style="background:${pinColors[pin.kind]}">${pin.kind[0]}</span>`,
        }),
      }).bindTooltip(label, { direction: "top", offset: [0, -14] })
      marker.on("click", () => onSelect(pin)).addTo(group)
      marker.getElement()?.setAttribute("aria-label", `Edit ${pin.name}`)
    }
    return () => {
      group.remove()
    }
  }, [map, pins, onSelect])
  return null
}

function MapPanel({
  title,
  children,
  close,
}: {
  title: string
  children: React.ReactNode
  close: () => void
}) {
  return (
    <section
      aria-label={title}
      className="absolute inset-x-3 top-18 z-10 max-h-[calc(100%-6rem)] overflow-y-auto overscroll-contain rounded-2xl border bg-card p-4 text-sm text-card-foreground shadow-xl sm:left-auto sm:w-80"
    >
      <header className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{title}</h2>
        <Button aria-label="Close panel" size="icon" variant="ghost" onClick={close}>
          <X />
        </Button>
      </header>
      {children}
    </section>
  )
}

const route = getRouteApi("/map")
export default function MapPage() {
  const host = useRef<HTMLDivElement>(null)
  const [scene, setScene] = useState<{ map: L.Map; info: MapInfo }>()
  const [problem, setProblem] = useState("")
  const [retry, setRetry] = useState(0)
  const search = route.useSearch()
  const navigate = route.useNavigate()
  const {
    wind = false,
    photo = "drone",
    relief = "off",
    opacity = 65,
    boundary = false,
    pins: showPins = true,
  } = search
  function filters(next: Partial<typeof search>) {
    void navigate({
      search: (previous) => ({ ...previous, ...next }),
      replace: true,
      resetScroll: false,
    })
  }
  const [allPins, setAllPins] = useState(false)
  const [pins, setPins] = useState<Pin[] | null>(() => {
    try {
      return readPins()
    } catch {
      return null
    }
  })
  const [layers, setLayers] = useState(false)
  const [placing, setPlacing] = useState(false)
  const [editing, setEditing] = useState<Pin | null>(null)
  const [savingError, setSavingError] = useState(false)
  const [tileFailed, setTileFailed] = useState(false)
  const tileError = useCallback(() => setTileFailed(true), [])
  const close = () => {
    setLayers(false)
    setEditing(null)
    setPlacing(false)
    setSavingError(false)
  }
  useEffect(() => {
    function syncPins(event: StorageEvent) {
      if (event.key !== storageKey && event.key !== null) return
      try {
        setPins(readPins())
      } catch {
        setPins(null)
      }
    }
    window.addEventListener("storage", syncPins)
    return () => window.removeEventListener("storage", syncPins)
  }, [])
  useEffect(() => {
    const controller = new AbortController()
    const container = host.current!
    let map: L.Map | undefined
    let observer: ResizeObserver | undefined
    async function start() {
      const response = await fetch("/api/map/info", { signal: controller.signal })
      if (!response.ok) throw Error()
      const info: MapInfo = await response.json()
      if (controller.signal.aborted) return
      const bounds = L.latLngBounds(info.bounds)
      map = L.map(container, {
        minZoom: 14,
        maxZoom: 23,
        zoomSnap: 0.25,
        zoomControl: false,
        attributionControl: false,
        maxBounds: bounds.pad(0.28),
        maxBoundsViscosity: 1,
      })
      const resize = () => {
        if (!map) return
        map.invalidateSize()
        // Limit the widest visible span to the locally cached USGS region.
        const span = Math.max(container.clientWidth, container.clientHeight)
        map.setMinZoom(Math.max(14, Math.ceil(Math.log2((span * 40075017) / (256 * 10500)))))
      }
      resize()
      fit(map, info)
      L.control.scale({ metric: false, position: "bottomleft", maxWidth: 80 }).addTo(map)
      observer = new ResizeObserver(resize)
      observer.observe(container)
      setScene({ map, info })
    }
    start().catch(() => {
      if (!controller.signal.aborted) setProblem("The ranch map could not load.")
    })
    return () => {
      controller.abort()
      observer?.disconnect()
      map?.remove()
    }
  }, [retry])
  useEffect(() => {
    if (!scene || !boundary) return
    const outline = L.geoJSON(scene.info.boundary, {
      interactive: false,
      style: { color: "#ffe677", weight: 3, fill: false, dashArray: "7 6" },
    }).addTo(scene.map)
    return () => {
      outline.remove()
    }
  }, [scene, boundary])
  const selectPin = useCallback((pin: Pin) => {
    setLayers(false)
    setEditing(pin)
  }, [])
  function persist(next: Pin[]) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setPins(next)
      filters({ pins: undefined })
      close()
    } catch {
      setSavingError(true)
    }
  }
  function download() {
    if (!pins) return
    const a = document.createElement("a")
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(exportPins(pins))], { type: "application/geo+json" })
    )
    a.download = "ranch-pins.geojson"
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  const panel = layers || editing
  return (
    <div
      className="relative isolate h-full overflow-hidden"
      onKeyDown={(event) => {
        if (event.key === "Escape") close()
      }}
    >
      <header className="absolute top-4 right-3 z-10">
        <h1 className="sr-only">Map</h1>
        <div className="flex gap-2 [&_button]:h-11 [&_button]:shadow-md">
          <Button
            aria-label="Wind"
            title="Ranch wind"
            aria-pressed={wind}
            disabled={!scene || placing || !!editing}
            variant="secondary"
            className="aria-pressed:bg-sky-700 aria-pressed:text-white"
            onClick={() => filters({ wind: !wind || undefined })}
          >
            <Wind aria-hidden />
            <span className="hidden min-[380px]:inline">Wind</span>
          </Button>
          <Button
            variant="secondary"
            aria-expanded={layers}
            disabled={!scene || placing || !!editing}
            onClick={() => setLayers(!layers)}
          >
            <Layers />
            Layers
          </Button>
          <Button
            aria-label="Add pin"
            disabled={!scene || !!panel || placing || !pins}
            onClick={() => setPlacing(true)}
          >
            <MapPin />
            <span className="hidden min-[380px]:inline">Add pin</span>
          </Button>
        </div>
      </header>
      <div className="relative isolate h-full overflow-hidden bg-[#18251f]">
        <div
          ref={host}
          className="ranch-map absolute inset-0 z-0"
          role="region"
          aria-label="Interactive ranch map"
        />
        {scene && (
          <>
            <Tiles {...scene} layer="context" opacity={1} onFailure={tileError} />
            <Tiles {...scene} layer={photo} opacity={1} onFailure={tileError} />
            {relief !== "off" && (
              <Tiles {...scene} layer={relief} opacity={opacity / 100} onFailure={tileError} />
            )}
            {wind && <WindLayer map={scene.map} suspended={placing || !!panel || tileFailed} />}
            {showPins && pins && !placing && (
              <Pins map={scene.map} pins={pins} onSelect={selectPin} />
            )}
            <div
              className="pointer-events-none absolute right-5 top-20 flex flex-col items-center text-xs font-bold text-white drop-shadow-md"
              aria-label="North is up"
            >
              N
              <svg width="18" height="24" viewBox="0 0 18 24" aria-hidden="true">
                <path d="M9 1 1 23 9 18 17 23Z" fill="white" />
                <path d="M9 1V18L17 23Z" fill="#99aaa4" />
              </svg>
            </div>
            <div className="absolute left-3 top-20 flex flex-col gap-1.5">
              <Button
                variant="secondary"
                size="icon-lg"
                aria-label="Show whole ranch"
                onClick={() => fit(scene.map, scene.info)}
              >
                <Crosshair />
              </Button>
              <Button
                variant="secondary"
                size="icon-lg"
                aria-label="Zoom in"
                onClick={() => scene.map.zoomIn()}
              >
                <Plus />
              </Button>
              <Button
                variant="secondary"
                size="icon-lg"
                aria-label="Zoom out"
                onClick={() => scene.map.zoomOut()}
              >
                <Minus />
              </Button>
            </div>
            {relief !== "off" && !placing && (
              <div className="absolute right-2 bottom-10 rounded-lg bg-black/80 px-3 py-2 text-xs text-white">
                {terrain[relief]} elevation (ft)
                <div className="my-1 h-2 w-36 rounded-full bg-[linear-gradient(to_right,#1c5287,#329d9f,#9fc17a,#f3d481,#b96c41,#f9eed9)]" />
                <div className="flex justify-between">
                  <span>220</span>
                  <span>270</span>
                  <span>320</span>
                </div>
              </div>
            )}
            {placing && (
              <>
                <Crosshair className="pointer-events-none absolute left-1/2 top-1/2 size-9 -translate-x-1/2 -translate-y-1/2 text-white drop-shadow-[0_1px_2px_black]" />
                <div className="absolute inset-x-2 bottom-10 mx-auto w-fit rounded-xl bg-card p-3 text-sm shadow-lg">
                  <p className="mb-2">Move the map under the crosshair.</p>
                  <div className="flex justify-between gap-2">
                    <Button variant="ghost" onClick={close}>
                      Cancel
                    </Button>
                    <Button
                      onClick={() => {
                        const { lat, lng } = scene.map.getCenter()
                        setPlacing(false)
                        setEditing({ id: "", name: "", kind: "Feeder", lat, lng })
                      }}
                    >
                      Place here
                    </Button>
                  </div>
                </div>
              </>
            )}
          </>
        )}
        {(!scene || problem || tileFailed) && (
          <div
            role="status"
            className="absolute inset-x-3 top-20 mx-auto w-fit rounded-xl bg-card px-3 py-2 text-sm shadow"
          >
            {problem || (tileFailed ? "Some map tiles could not load." : "Loading ranch imagery…")}
            {(problem || tileFailed) && (
              <Button
                variant="ghost"
                onClick={() => {
                  setScene(undefined)
                  setProblem("")
                  setTileFailed(false)
                  setRetry(retry + 1)
                }}
              >
                Retry
              </Button>
            )}
          </div>
        )}
        {layers && (
          <MapPanel title="Map layers" close={close}>
            <fieldset className="space-y-2">
              <legend className="font-semibold">Aerial photo</legend>
              {Object.entries(photos).map(([key, label]) => (
                <label key={key} className="flex min-h-10 cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="photo"
                    checked={photo === key}
                    onChange={() => filters({ photo: key === "aerial" ? "aerial" : undefined })}
                  />
                  {label}
                </label>
              ))}
            </fieldset>
            <fieldset className="my-3 space-y-2 py-2">
              <legend className="font-semibold">Elevation overlay</legend>
              <div className="grid grid-cols-3 gap-1">
                {Object.entries(terrain).map(([key, label]) => (
                  <Button
                    key={key}
                    title={
                      key === "surface"
                        ? "Includes trees and buildings"
                        : key === "ground"
                          ? "Ground elevation only"
                          : undefined
                    }
                    aria-pressed={relief === key}
                    variant={relief === key ? "default" : "outline"}
                    size="sm"
                    onClick={() =>
                      filters({ relief: key === "ground" || key === "surface" ? key : undefined })
                    }
                  >
                    {label}
                  </Button>
                ))}
              </div>

              {relief !== "off" && (
                <label className="block">
                  Opacity {opacity}%
                  <input
                    className="mt-2 w-full"
                    type="range"
                    min="0"
                    max="100"
                    value={opacity}
                    onChange={(e) => filters({ opacity: +e.target.value })}
                  />
                </label>
              )}
            </fieldset>
            <label className="flex min-h-10 items-center gap-2">
              <input
                type="checkbox"
                checked={boundary}
                onChange={() => filters({ boundary: !boundary || undefined })}
              />
              Approximate ranch boundary
            </label>
            {!!pins?.length && (
              <label className="flex min-h-10 cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={showPins}
                  onChange={() => filters({ pins: showPins ? false : undefined })}
                />
                Show pins
              </label>
            )}
            {pins?.slice(0, allPins ? undefined : 5).map((pin) => (
              <button
                type="button"
                key={pin.id}
                className="mt-1 flex w-full items-center gap-2 rounded-lg p-2 text-left hover:bg-muted"
                onClick={() => {
                  scene?.map.setView([pin.lat, pin.lng], Math.max(scene.map.getZoom(), 20))
                  filters({ pins: undefined })
                  close()
                }}
              >
                <span
                  className="grid size-6 shrink-0 place-items-center rounded-full text-xs font-bold text-white"
                  style={{ background: pinColors[pin.kind] }}
                >
                  {pin.kind[0]}
                </span>
                <span className="truncate">{pin.name}</span>
                <Crosshair className="ml-auto size-4 shrink-0" aria-hidden />
              </button>
            ))}
            {pins && pins.length > 5 && (
              <Button variant="ghost" className="w-full" onClick={() => setAllPins(!allPins)}>
                {allPins ? "Show less" : "Show more"}
              </Button>
            )}
            {!!pins?.length && (
              <Button variant="outline" className="mt-2" onClick={download}>
                <Download />
                Export pins
              </Button>
            )}
          </MapPanel>
        )}
        {editing && pins && (
          <MapPanel title={editing.id ? "Edit pin" : "Add pin"} close={close}>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault()
                const next = {
                  ...editing,
                  id: editing.id || crypto.getRandomValues(new Uint32Array(4)).join("-"),
                  name: editing.name.trim() || editing.kind,
                }
                persist([...pins.filter((p) => p.id !== next.id), next])
              }}
            >
              <label className="block">
                Type
                <select
                  className="mt-1 block w-full rounded-lg border bg-card p-2 text-base"
                  value={editing.kind}
                  onChange={(e) => setEditing({ ...editing, kind: e.target.value as Kind })}
                >
                  {kinds.map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                Name
                <input
                  className="mt-1 block w-full rounded-lg border p-2 text-base"
                  value={editing.name}
                  maxLength={80}
                  placeholder={editing.kind}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </label>
              <p className="text-xs text-muted-foreground">
                Pins stay in this browser on this site.
              </p>
              {savingError && (
                <p role="alert">Could not save your changes. Check browser storage.</p>
              )}
              <div className="flex justify-between gap-2">
                {editing.id && (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      if (window.confirm("Delete this pin?"))
                        persist(pins.filter((p) => p.id !== editing.id))
                    }}
                  >
                    Delete pin
                  </Button>
                )}
                <Button type="submit" className="ml-auto">
                  Save pin
                </Button>
              </div>
            </form>
          </MapPanel>
        )}
      </div>
      <footer className="absolute inset-x-0 bottom-0 flex flex-wrap justify-between gap-x-2 bg-black/70 px-2 py-1 text-[10px] text-white sm:px-3 sm:text-xs">
        <span>{photos[photo]}</span>
        {boundary && <span>Approximate boundary</span>}
        {!pins && <span>Pin storage unavailable</span>}
        <span className="flex gap-2">
          <span>USDA</span>
          <span>USGS</span>
          <a href="https://leafletjs.com/" className="underline">
            Leaflet
          </a>
        </span>
      </footer>
    </div>
  )
}
