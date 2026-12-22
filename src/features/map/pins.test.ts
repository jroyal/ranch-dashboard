import { afterEach, expect, it } from "vitest"
import { exportPins, readPins, storageKey, type Pin } from "./pins"

const pin: Pin = { id: "one", name: "North feeder", kind: "Feeder", lat: 39.42, lng: -104.16 }
afterEach(() => localStorage.removeItem(storageKey))

it("keeps pin coordinates and type when exported to GeoJSON", () => {
  localStorage.setItem(storageKey, JSON.stringify([pin]))
  expect(exportPins(readPins())).toEqual({
    type: "FeatureCollection",
    features: [
      {
        id: "one",
        type: "Feature",
        properties: { name: "North feeder", kind: "Feeder" },
        geometry: { type: "Point", coordinates: [-104.16, 39.42] },
      },
    ],
  })
})

it("does not silently replace unreadable pin data", () => {
  expect(readPins()).toEqual([])
  localStorage.setItem(storageKey, JSON.stringify([{ ...pin, kind: "unrecognized" }]))
  expect(readPins).toThrow()
  expect(localStorage.getItem(storageKey)).toContain("unrecognized")
})
