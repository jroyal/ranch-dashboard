# Dashboard agent instructions

Read the parent `/home/james/AGENTS.md` and the [workstream tracker](docs/workstreams.md).
Read [dashboard design principles](docs/design-principles.md) before changing the interface. Apply them to related views.

## Work directly by default

The primary agent owns architecture, implementation, design iterations, debugging, validation, documentation, tracking, and commits.
Handle small changes, configuration, routine tests, and documentation directly.

## Delegate selectively

- For significant changes, request an independent review before closing the workstream.
- Use Terra for visual review and browser testing. Use Sol for substantial code reviews.
- Consider Sol for large, isolated tasks or repetitive refactoring when delegation saves work.
- Give each reviewer a specific question and the relevant files or preview URL.
- Reuse one reviewer across related changes. Avoid duplicate reviews and repeated handoffs.

## Validate and record changes

1. For code changes, run `pnpm check` for Oxlint, Oxfmt, and TypeScript.
2. Run `pnpm test` and `pnpm build` for code changes.
3. If a check fails, correct the problem and repeat the check.
4. Update the architecture notes and decisions when they change.
5. Record progress, validation results, and remaining gaps in the [tracker](docs/workstreams.md).
6. Stage explicit paths for each logical rollback point.
7. Keep each commit scoped to its workstream.
