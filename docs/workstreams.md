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

Weather validation passed: 10 frontend tests, checks and build, and 46 backend tests.
Independent mobile and desktop QA passed, including failure states. Owner feedback remains pending.
Production does not yet serve Weather. No deployment was made.

Outlook revision uses hourly temperature columns and daily range bars (`4d30ac7`).
The build and all 15 frontend tests passed. Independent visual review remains in progress.

Right now presents all 22 reported sensor types in expandable groups (`a7220fc`).
The build, checks, and 18 frontend tests passed. Browser review checked 320, 390, and 1440 pixels in both themes.
The owner preview remains local. No deployment was made.
