# Our Lady of Mt. Carmel Parish

*Created: 2026-12-24T14:11:14-06:00 · Updated: 2026-12-31T06:53:45-06:00*

A web app for a Catholic parish, with a public site and an admin portal for parish staff. It is still being built.

To run the app with a test inbox for its emails, run `node tools/dev.mjs`. It starts both, prints both addresses, and stops both on Ctrl+C. Nothing leaves the PC. Install the inbox once with `bash tools/get-tools.sh mailpit`. F5 still works as before.

Before the "Coming soon" lock is switched off for the launch, run `node tools/launch-check/not-ready.mjs`. It lists every page that is not ready, and it fails while one is left.

To make a new preview code, run `node tools/preview-code/preview-code.mjs` in a PowerShell window. Type the code only into the host's control panel, never into a file or a chat.

## License

The code is under the [MIT license](LICENSE).

The license does not cover the parish's name, logo, photos and texts. They stay the parish's own, and nobody may use them without its permission.

## Changes

Pull requests from others are not accepted. Please report a security problem in private, on this repository's Security page.
