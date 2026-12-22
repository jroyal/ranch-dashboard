# ranch-dashboard

Vite/React frontend for the ranch energy dashboard.

This project is intended to live separately from `ranch-data`. It talks to the
data API over HTTP and does not read the database directly.

## Requirements

- Node.js with Corepack enabled.
- pnpm through the `packageManager` field in `package.json`.

## Setup

```bash
corepack enable
pnpm install
```

## Local Development

Run the dashboard against a local FastAPI server on `127.0.0.1:8765`:

```bash
pnpm dev
```

By default, Vite proxies `/api/*` to `http://127.0.0.1:8765`.

To point local development at a deployed API instead, create `.env.local`:

```bash
VITE_API_BASE_URL=https://ranch.example.com/api
```

Replace `ranch.example.com` with the real Cloudflare-routed domain.

## Commands

```bash
pnpm dev
pnpm build
pnpm preview
```

## Deployment

The production build uses same-origin API requests under `/api`.

Expected routing:

```text
https://ranch.example.com/        -> dashboard static assets
https://ranch.example.com/api/*   -> FastAPI through Cloudflare Tunnel
```

The included `wrangler.jsonc` is a starting point for deploying the built Vite
assets through Cloudflare Workers Static Assets:

```bash
pnpm deploy
```

Cloudflare routing for `/api/*` is configured outside this repository.

## Project documentation

- [Workstreams](docs/workstreams.md)
- [Architecture](docs/architecture.md)
- [Decisions](docs/decisions.md)
- [Development and recovery](docs/development.md)
