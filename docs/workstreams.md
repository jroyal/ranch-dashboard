# Workstreams

| Workstream | Status | Scope |
| --- | --- | --- |
| Foundation | Complete | Routing, shared shell, theme, and live overview; implementation `62165ac` |
| Energy | Complete | Energy dashboard extraction and polling; implementation `597de5b` |
| Weather | Right now revision; owner feedback pending | Ranch observations and two forecast layouts; implementation `9f6d055` |
| Overview expansion | Backlog | Additional overview information |
| Cameras | Backlog | Camera views |
| Map | Backlog | Ranch map |
| Alerts | Backlog | Alert views |

Independent QA passed against the live API and simulated HTTP 503 responses.
QA checked keyboard tabs, theme persistence, and layouts at 320, 390, and 1440 pixels.
A Playwright clock check confirmed the five-minute refresh. No deployment was made.

Regression tests: `0408dbd`. Mobile chart fixes: `5514d5a` and `aa19d8c`.

Shared formatting: `ebb1d27`.

Weather validation passed: 18 frontend tests, checks and build, and 47 backend tests.
Independent mobile and desktop QA passed, including failure states. Owner feedback remains pending.
Production does not yet serve Weather. No deployment was made.

Outlook revision uses hourly temperature columns and daily range bars (`4d30ac7`).
Independent mobile and desktop visual review passed.

Right now presents all 22 reported sensor types in expandable groups.
Frontend commits: `240f4dd`, `d646993`, `a7220fc`, and `df7ea16`.
Backend sensor series commit: `1b0919f`.
The build, checks, and 18 frontend tests passed. Browser review checked 320, 390, and 1440 pixels in both themes.
QA reverified wind behavior. The owner preview remains local, with feedback pending.
No deployment was made.
