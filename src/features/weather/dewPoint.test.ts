import { expect, it } from "vitest"
import { dewPoint } from "./dewPoint"
it("calculates dew point from paired valid outdoor readings", () => {
  expect(dewPoint(20, 50)).toBeCloseTo(9.255, 2)
  expect(dewPoint(15, 100)).toBeCloseTo(15)
  for (const rh of [null, undefined, 0, -1, 101, NaN]) expect(dewPoint(20, rh)).toBeNull()
  expect(dewPoint(null, 70)).toBeNull()
})
