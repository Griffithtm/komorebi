# Writing references

`writing-references.json` is a transformed version of 212 KanjiVG SVG files already bundled in
`frontend/src/features/practice/assets/strokes/`. Original source: KanjiVG r20250816,
© Ulrich Apel, https://github.com/KanjiVG/kanjivg/releases/tag/r20250816.
License: CC BY-SA 3.0, https://creativecommons.org/licenses/by-sa/3.0/.
The transformed point data is distributed under the same license.

Transformation: retain stroke paths in canonical order, sample cubic curves and resample each
stroke to 32 whole-viewBox normalized points. Rebuild with
`node frontend/tools/writing-spike/pack.js`; then rebuild parity cases with
`node frontend/tools/writing-spike/parity.js` and run both test suites.
No remote resource or XML is resolved at runtime.
