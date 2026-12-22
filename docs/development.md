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
3. Run `pnpm test`.
4. Check direct navigation to `/` and `/energy`.
5. Check the affected routes and data states in a browser.

The commands should complete without errors. If a check fails, correct the issue and run it again.

`pnpm test` runs five regression tests with Vitest and happy-dom.
Browser checks cover chart layout and the actual refresh timer.

## Roll back

The initial known-good commit is `caeb344`. Later commits have dependencies on earlier commits.
For a full rollback, review later commits and revert dependent commits in reverse chronological order.
Include documentation and test commits when their contents depend on the reverted code.

1. Identify the affected commits with `git log --oneline`.
2. Review the commit with `git show <commit>`.
3. Revert each selected commit with `git revert <commit>`, starting with the newest.
4. Run the validation steps again.
5. Deploy the reverted build through the normal deployment process.

The previous behavior should return. If it does not, inspect the deployment and API routing.
Coordinate production changes with the owner.
