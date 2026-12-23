const reads =
  /^\/api\/(?:dashboard|weather|map\/(?:info|(?:drone|aerial|ground|surface|context)\/\d{2}\/\d{1,7}\/\d{1,7}\.png))$/

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url)
    if (!pathname.startsWith("/api/")) return env.ASSETS.fetch(request)
    if (request.method !== "GET" || !reads.test(pathname))
      return new Response(null, { status: 404 })

    // Both destinations share one Access audience. The production edge validates the session again.
    const jwt = request.headers.get("Cf-Access-Jwt-Assertion")
    if (!jwt || !/^[\w-]+\.[\w-]+\.[\w-]+$/.test(jwt)) return new Response(null, { status: 401 })
    const upstream = await fetch("https://dashboard.royalranch.net" + pathname, {
      headers: { Cookie: "CF_Authorization=" + jwt },
      redirect: "manual",
      cache: "no-store",
    })
    if (upstream.status >= 300 && upstream.status < 400) return new Response(null, { status: 401 })
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("Content-Type") || "application/octet-stream",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    })
  },
}
