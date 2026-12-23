# MathJax 3.2.2 (vendored)

From the `mathjax` npm package, unmodified: `es5/tex-svg-full.js` (LaTeX in, SVG shapes out, every TeX
extension built in, including chemistry with `\ce{...}`). Licence: Apache-2.0 (see LICENSE).

Chosen over KaTeX because the board is a canvas: MathJax gives SVG outlines that draw and export
cleanly; KaTeX gives HTML that needs web fonts. Loaded only when a board has an equation.

To upgrade: put the new version in `vendor/mathjax-<version>/` and change `MATHJAX` in
`js/modules/whiteboard/equation.js` and the list in `sw.js`.
