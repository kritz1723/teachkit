# pdf.js 6.5.438 (vendored)

From the `pdfjs-dist` npm package, unmodified: `build/pdf.min.mjs`, `build/pdf.worker.min.mjs`,
`cmaps/`, `standard_fonts/`, `iccs/`, and the image decoders in `wasm/` (JPEG 2000, JBIG2, colour
profiles; the scripting sandbox is left out). Licence: Apache-2.0 (see LICENSE and wasm/LICENSE_*).

To upgrade: put the new version in `vendor/pdfjs-<version>/` and change `PDFJS` in
`js/modules/material/pdf.js`. The folder name carries the version so the service worker can keep
these files cached for good.
