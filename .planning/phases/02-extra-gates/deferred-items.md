---
created: "2026-12-25T20:15:00-06:00"
updated: "2026-12-25T20:22:57-06:00"
---

# Phase 2: Deferred Items

## Deferred Items

- Found in 02-35. On Windows, a stopped Lighthouse run leaves the profile folder of its browser (about 1.4 MB) in the temp folder. No program stays behind. Accepted by the owner (D-215).
- Found in 02-35 by reading the installed browser launcher, not tried. It ends its browser at SIGINT and SIGTERM, but not at SIGHUP. So on Linux, closing the terminal might leave the browser running. Accepted by the owner (D-216).
