# Task #46 Green evidence

- `CI=1 node_modules/.bin/vitest run src/shared/styles/globals.test.ts --reporter=verbose` — 2 passed.
- `bash /tmp/distrilux-f04-evidence/green-playwright.sh` — 6 passed. The manager menu fits at 1024 × 614 and 1092 × 614 CSS px with zero overflow. Both roles fit at 1280 × 768. At 819 × 614 the manager menu retains 53 px of scroll range. Wheel, Tab, End, and axe assertions passed.
- `bash /tmp/distrilux-f04-evidence/visual.sh` — 18 menu and page captures, 11 table captures, and 9 modal captures. Measurements are in `green-matrix.jsonl` alongside the `after-*.png` captures and focused test logs in `/tmp/distrilux-f04-evidence/`.

The table matrix used the admin table at all nine sizes and the customer table at the two widths where it rendered. The capture script temporarily exposed the admin table below its normal table breakpoint, widened table content, and limited the admin registration dialog height to expose the real scroll containers. Those diagnostic overrides applied only in the capture browser. The menu and page were captured at their natural dimensions.

The 1024, 1280, and 1366 nominal widths used a 768 px baseline height. The 100%, 110%, and 125% layout equivalents used CSS viewport heights of 768, 698, and 614 px, respectively. The runtime was headless Chromium on Fedora with classic scrollbar emulation. Native zoom, Windows, Edge, Firefox, and the WebKit fallback rendering were outside this run. The fallback declarations were checked by Vitest.

## Refactor review

Production diff inspection found two changed files, `globals.css` and `portal-menu.tsx`. The standard width is declared on every element because it does not inherit, and the root declaration applies to the viewport. The standard declarations take precedence over WebKit pseudo-element styling in the Chromium run. The pseudo-elements provide rounded corners and a contrasting hover where the fallback is used. The desktop gap uses the existing 1000 px width threshold. The review retained the Green implementation and reused its eight focused results.

## Comparative captures

- [Before at the 1366 px / 125% equivalent](evidence/before-MANAGER-1366-1.25.png) and [after at the same dimensions](evidence/after-MANAGER-1366-1.25.png).
- [After with necessary menu and page scrolling](evidence/after-MANAGER-1024-1.25.png).
- [Table scrollbar](evidence/after-ADMIN-1024-1.25-table.png) and [modal scrollbar](evidence/after-ADMIN-1024-1.25-modal.png).
- [Measured matrix](evidence/green-matrix.jsonl).

Firefox 162.0 on Fedora passed a standalone CSS smoke check with the production declarations and tokens on a nested horizontal and vertical scroll surface. The computed width was `thin` and the computed colors matched the Chromium values. This check covered the standard properties on a fixture. The Firefox portal matrix was outside its scope. [Firefox smoke capture](evidence/firefox-scrollbar.png).
