import { render, cleanup } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { Updated } from "./dashboard"

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
it("shows the date only for readings outside the current ranch day", () => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date("2026-12-24T01:00:00Z"))
  const view = render(<Updated value="2026-12-23T22:00:00Z" timezone="America/Chicago" />)
  expect(view.getByText("Updated 4:00 PM").getAttribute("title")).toContain("Dec 23")
  view.rerender(<Updated value="2026-12-23T05:00:00Z" timezone="America/Chicago" />)
  expect(view.getByText(/Updated Dec 22.*11:00 PM/)).toBeTruthy()
})
