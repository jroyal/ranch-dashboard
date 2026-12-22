export const kinds = ["Feeder", "Blind", "Well", "Other"] as const
export type Kind = (typeof kinds)[number]
export type Pin = { id: string; name: string; kind: Kind; lat: number; lng: number }
export const storageKey = "ranch-map-pins-v1"

export function readPins(): Pin[] {
  const list: Pin[] = JSON.parse(localStorage.getItem(storageKey) ?? "[]")
  if (
    !Array.isArray(list) ||
    !list.every(
      (p) =>
        p &&
        typeof p.id === "string" &&
        typeof p.name === "string" &&
        kinds.includes(p.kind) &&
        Number.isFinite(p.lat) &&
        Number.isFinite(p.lng)
    )
  )
    throw Error("Invalid pin data")
  return list
}

export function exportPins(pins: Pin[]) {
  return {
    type: "FeatureCollection",
    features: pins.map(({ id, name, kind, lat, lng }) => ({
      type: "Feature",
      id,
      properties: { name, kind },
      geometry: { type: "Point", coordinates: [lng, lat] },
    })),
  }
}
