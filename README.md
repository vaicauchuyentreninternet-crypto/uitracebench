# UITraceBench

[Open the interactive demo](https://vaicauchuyentreninternet-crypto.github.io/uitracebench/).

**A screenshot can show the field. The replay shows why you can't type into it.**

UITraceBench pairs a rendered browser snapshot with a repeatable interaction and a measurable assertion. The prototype demonstrates a focus regression in an original synthetic inventory form. It does not score visual quality or audit arbitrary sites.

## Try the demo

- **No setup:** Download [`index.html`](index.html) and open it in a browser. Press **Replay before**, leave the page untouched until the result appears, then press **Replay after**. The same simulated refresh runs in both cases.
- **With artifacts:** Install Node.js 22+, then run:

  ```sh
  npm install
  npx playwright install chromium
  npm test
  ```

  On a fresh Linux runner, use `npx playwright install --with-deps chromium` if system libraries are missing.

The runner replays the interaction at 1,060×850 and 390×844 CSS pixels; these are Chromium viewport sizes, not physical-device or Safari tests. The buggy fixture is an **expected negative control**: the run fails if the bug stops reproducing unexpectedly or if the fixed case regresses.

## What the result means

| Fixture | What the refresh does | Expected outcome |
| --- | --- | --- |
| Before | Recreates the form, even if the input only has focus | Different DOM node, lost focus, first keystroke missed |
| After | Updates the background counter without replacing the form | Same DOM node stays focused and receives the first keystroke |

1. Focus the initially blank input.
2. Wait for the refresh, without any typing.
3. Compare the DOM node and active element, then send one keystroke.

Expected outcomes are not measured results. A successful `npm test` writes actual screenshots of each rendered card before and after the update, a Markdown table, and JSON observations to `evidence/`. Each row includes viewport, exact criterion, and browser version in the report. An agent can use [`SKILL.md`](SKILL.md) to inspect the artifacts. There is no model API, trained evaluator, or network access inside the demo page.

## Next meaningful extension

Provide a brief and two candidate layouts for a blind, human-reviewed comparison, with the browser scoring layout constraints independently. Keep style judgment separate from measurable failures.

See the [recorded replay](EVIDENCE.md) for real Chromium screenshots and results.
