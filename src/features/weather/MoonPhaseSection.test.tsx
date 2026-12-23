import { render } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { MoonPhaseSection } from "./MoonPhaseSection"

afterEach(() => {
  vi.useRealTimers()
})

it("shows illumination and dates the December 24 UTC full moon in ranch time", () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date("2026-12-24T01:00:00Z"))
  const moon = render(<MoonPhaseSection timezone="America/Chicago" />)
  expect(moon.getByText("Full moon")).toBeTruthy()
  expect(moon.getByText("100% illuminated")).toBeTruthy()
  expect(moon.getByText("Wed, Dec 23")).toBeTruthy()
  moon.unmount()
})
