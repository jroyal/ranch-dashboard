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
