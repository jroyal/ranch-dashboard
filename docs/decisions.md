# Decisions

- Keep the frontend separate from `ranch-data` and use its HTTP API.
- Use TanStack Router for routes and TanStack Query for server state.
- Use a responsive shared shell for desktop and mobile navigation.
- Use Oxlint and Oxfmt for linting and formatting.
- The primary agent implements changes directly by default. Follow the [delegation and review guidance](../AGENTS.md) for significant or isolated work.
- Keep commits scoped to the assigned work. Stage explicit paths before each commit.
- Show independent forecast sources and their status. Do not combine their forecasts.
- Give Outlook a compact forecast chart with hourly columns and daily temperature ranges.
- Show the Open-Meteo forecast by default. Let the owner select NWS and remember the selection.
- Use the provider's temperature limits. Show unavailable limits as missing.
- Show measured ranch conditions in Right now. Keep provider forecasts in their own section.
- Give each reporting sensor group a compact widget and measured history. Keep the additional sensors in an expandable group.
- Preserve missing history readings as gaps. Show wind direction with a compass and separate history points.
- Use the outdoor array for Outdoor and the Ecowitt hub for Barn.
- Use temperature and humidity channel 1 for Trailer until the owner confirms its location.

- Display rainfall in inches and rain rate in inches per hour. Convert API millimeters only for display.
- Show solar production, ranch use, and battery power in watts. Report battery charging from its own reading.
- Show daily totals in kilowatt-hours. Label unverified totals as estimates.
- Keep diagnostics and detailed history in expandable sections on Energy.
- Keep map imagery in a private cache outside the static build. Render only requested tiles.
- Keep pins separate from imagery. Use browser storage during preview and GeoJSON for portable copies.

## Cloudflare deployment, 2026-12-23

- Serve the frontend on a Worker. Keep all API requests on the existing tunnel.
- Use separate processes for dashboard reads and weather uploads. A reader restart leaves the hubs connected.
- Require Access on the hostname. Limit the login exception to the Ecowitt upload path.
- Keep the existing per-hub authentication. Never put tokens in route patterns.
- Copy the Royal Ranch Uploads allow rules at launch. The dashboard can change independently.
- Keep survey files on tools. Exclude the survey files and credentials from the Worker build.

See the [production runbook](production.md).

## 2026-12-23 · Shared dashboard access

Use one Access application for production and version previews. This keeps membership and session validation consistent.
Use a preview proxy for production reads. This avoids cross-site cookies in the browser and requires no service credential.
Keep production releases static and keep ingestion outside the proxy.

## Current readings and shared views

Keep outdoor humidity with outdoor temperature. Show calculated dew point in the remaining card.
Use the [WMO formula documented by Vaisala](https://docs.vaisala.com/r/M212417EN-N/en-US/GUID-EBE2B115-3C98-4C8C-9F2D-A2FF1EFECFCC).
Pair history samples by timestamp. Leave gaps when either input is missing.
Show dates for prior readings and keep the complete timestamp available on hover.
Keep the map elevation scale because its colors correspond to elevation.

## Wind direction

Use a single measured wind vector across the ranch. Keep Wind off by default and store the selection in the URL.
Limit particle density and frame rate. Suspend animation for stale or missing readings and honor reduced motion.
