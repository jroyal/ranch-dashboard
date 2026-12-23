import { afterEach, expect, it, vi } from "vitest"
import worker from "./preview.mjs"

const headers = { "Cf-Access-Jwt-Assertion": "test.session.only", Cookie: "unrelated=true" }
const request = (path, init = { headers }) => new Request("https://preview.example" + path, init)
afterEach(() => vi.unstubAllGlobals())

it.each(["weather", "dashboard", "map/info", "map/aerial/16/111/222.png"])(
  "relays only the user session for %s",
  async (path) => {
    const upstream = vi.fn(
      async () =>
        new Response("data", {
          headers: { "Set-Cookie": "unsafe=1", "Content-Type": "application/json" },
        })
    )
    vi.stubGlobal("fetch", upstream)
    const result = await worker.fetch(request("/api/" + path + "?ignored=true"))
    expect(upstream).toHaveBeenCalledWith("https://dashboard.royalranch.net/api/" + path, {
      headers: { Cookie: "CF_Authorization=test.session.only" },
      redirect: "manual",
      cache: "no-store",
    })
    expect(await result.text()).toBe("data")
    expect(result.headers.get("Set-Cookie")).toBeNull()
    expect(result.headers.get("Cache-Control")).toBe("private, no-store")
  }
)
it("blocks writes, ingestion and requests without a session", async () => {
  const upstream = vi.fn()
  vi.stubGlobal("fetch", upstream)
  expect((await worker.fetch(request("/api/weather", {}))).status).toBe(401)
  expect((await worker.fetch(request("/api/weather", { method: "POST", headers }))).status).toBe(
    404
  )
  expect((await worker.fetch(request("/api/ingest/ecowitt/example"))).status).toBe(404)
  expect(upstream).not.toHaveBeenCalled()
})
it("handles Access redirects and serves SPA routes", async () => {
  vi.stubGlobal("fetch", async () => Response.redirect("https://login.example"))
  expect((await worker.fetch(request("/api/weather"))).status).toBe(401)
  const assets = { fetch: async () => new Response("page") }
  expect(await (await worker.fetch(request("/weather"), { ASSETS: assets })).text()).toBe("page")
})
