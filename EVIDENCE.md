# Recorded demo

Playwright 1.62.1 and Chromium 158.0.8127.0, using a locally installed Chrome Headless Shell via `UITRACEBENCH_CHROMIUM_EXECUTABLE`.

| Viewport (CSS pixels) | Fixture | Same DOM node | Still focused | First key accepted |
| --- | --- | --- | --- | --- |
| 1060×850 | Before | No | No | No |
| 1060×850 | After | Yes | Yes | Yes |
| 390×844 | Before | No | No | No |
| 390×844 | After | Yes | Yes | Yes |

Both screenshots below were captured immediately **after** the simulated refresh at 390×844, before the first keystroke check. The left panel is the expected failing control.

| Before the fix | After the fix |
| --- | --- |
| ![Before: recreated input has no focus outline and the replay reports focus lost](evidence-buggy.png) | ![After: same input has a focus outline and the replay reports focus retained](evidence-fixed.png) |

Run `npm test` to produce the full evidence on your machine, including before-refresh captures and the JSON measurements. This synthetic browser replay is not an iOS/Safari or design-quality test.
