# Architecture

The dashboard is a Vite and React frontend. It requests ranch data through HTTP.
It does not access the database directly. The API is maintained separately in `ranch-data`.

Production requests use the same-origin `/api` path. Cloudflare routes API traffic outside this repository.
During local development, Vite proxies `/api` to `127.0.0.1:8765` by default.
`VITE_API_BASE_URL` can select a different API endpoint.

Foundation work introduces TanStack Router and TanStack Query. The shared shell provides navigation and theme controls.
The overview and energy pages consume API data. See [workstreams](workstreams.md) for current status.
