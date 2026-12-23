import { render } from "@testing-library/react"
import { expect, it } from "vitest"
import { MoonIcon } from "./MoonIcon"

it("labels the weekly moon with its forecast phase and illumination", () => {
  const moon = render(<MoonIcon date={new Date("2026-12-24T01:00:00Z")} className="size-5" />)
  expect(moon.getByRole("img", { name: "Moon phase: Full moon, 100% illuminated" })).toBeTruthy()
  moon.unmount()
})
