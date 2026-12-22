# Development and recovery

## Run locally

1. Enable Corepack with `corepack enable`.
2. Install dependencies with `pnpm install`.
3. Start the API on `127.0.0.1:8765`, or set `VITE_API_BASE_URL` in `.env.local`.
4. Start the dashboard with `pnpm dev`.
5. Open the URL that Vite prints.

The dashboard should load and request API data. If data does not load, check the API and Vite proxy.
Do not commit `.env.local` or credentials.

## Validate

1. Run `pnpm build`.
2. Run `pnpm check`.
3. Check direct navigation to `/` and `/energy`.
4. Check the affected routes and data states in a browser.

The commands should complete without errors. If a check fails, correct the issue and run it again.

## Roll back

1. Identify the affected commit with `git log --oneline`.
2. Review the commit with `git show <commit>`.
3. Create a reversal with `git revert <commit>`.
4. Run the validation steps again.
5. Deploy the reverted build through the normal deployment process.

The previous behavior should return. If it does not, inspect the deployment and API routing.
Coordinate production changes with the owner.
