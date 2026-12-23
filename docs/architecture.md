# Architecture

The dashboard is a Vite and React frontend. It requests ranch data through HTTP.
It does not access the database directly. The API is maintained separately in `ranch-data`.

Production requests use the same-origin `/api` path. Cloudflare routes API traffic outside this repository.
During local development, Vite proxies `/api` to `127.0.0.1:8765` by default.
`VITE_API_BASE_URL` can select a different API endpoint.

TanStack Router serves the overview at `/` and energy at `/energy`. The shared shell provides navigation and theme controls.
TanStack Query shares `/api/dashboard` data between the pages. It refreshes every five minutes while active.
See [workstreams](workstreams.md) for current status.

Weather provides `/weather` and an overview card. Both share `/api/weather` through TanStack Query.
The query refreshes every five minutes while active. Outlook shows ranch readings and the selected forecast provider.
The API reports station observations, NWS, and Open-Meteo separately. Each source has its own status.
The API runbook is `~/ranch-data/docs/specs/weather-dashboard-api.md`.

The [map](map.md) uses Leaflet on the lazy-loaded `/map` route.
[Production](production.md) and the private preview serve metadata at `/api/map/info` and PNG tiles at `/api/map/{layer}/{z}/{x}/{y}.png`.
GDAL reads cached survey rasters and converts the requested area to Web Mercator.
The boundary and pins use separate vector layers. Pin exports use GeoJSON longitude and latitude order.

## Cloudflare version previews

The [preview build](production.md#protected-version-previews) adds `deploy/preview.mjs` to the existing Worker.
The browser requests the same API paths on each hostname.
The preview forwards GET requests for dashboard data, weather, map information and tiles to the production hostname.
It sends the Access assertion as the authorization cookie for the shared application.
The production edge checks the session again. The proxy blocks redirects and discards cookies from responses.

## Shared presentation

The [design principles](design-principles.md) apply across the dashboard.
`src/components/dashboard.tsx` supplies page headings, refresh controls, timestamps, readings and overview sections.
`src/components/chart-points.tsx` supplies square chart markers for isolated samples and selected points.
The router validates Weather `source`, Energy `tab` and map display options.
Missing or invalid selections use the default view. The browser can retain the last forecast choice.

## Wind overlay

Map mounts the shared weather query only when the wind layer is enabled.
The layer uses the current station speed and bearing. It ignores forecasts and gusts.
The Leaflet canvas sits above imagery and below boundaries and pins. Map gestures pass through it.
The browser cancels the animation and removes map listeners when the layer stops.
