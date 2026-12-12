# Task #46 Red evidence

Baseline production commit: `bacaca699a65551b1025d053f8e931bb861e33a3`.

| Focused command                                                                          | Result                                                                                                                                                                                                                                                                            |
| ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CI=1 node_modules/.bin/vitest run src/shared/styles/globals.test.ts --reporter=verbose` | 1 passed, 1 failed. The token contrast assertions passed. The fallback assertion found no WebKit scrollbar selector.                                                                                                                                                              |
| `bash /tmp/distrilux-f04-evidence/red-playwright.sh`                                     | Both roles fit at 1280 × 768 CSS px. Computed scrollbar width and color were `auto` on the document root and menu. The manager menu overflow was 1 px at both 1024 × 614 and 1092 × 614 CSS px, where the expected overflow was 0.                                                |
| `bash /tmp/distrilux-f04-evidence/red-playwright-input.sh`                               | 1 passed. At 819 × 614 CSS px the wheel scrolled the menu, Tab reached Sign Out, End scrolled the menu, and axe reported zero violations. This focused rerun supersedes the initial input assertion, which expected Tab alone to scroll even though Sign Out was already visible. |

On the opaque canvas track, the control-border thumb has 5.12:1 contrast and the text-secondary fallback hover has 10.24:1 contrast.

## Before captures

Local evidence directory: `/tmp/distrilux-f04-evidence/`.

- `before-MANAGER-1366-1.25.png`: native classic scrollbar in the 1092 × 614 CSS px viewport.
- `before-ADMIN-1366-1.25.png`: admin comparison at the same viewport.
- `before-MANAGER-1280-1.png` and `before-ADMIN-1280-1.png`: both menus fit at 1280 × 768 CSS px.
- `baseline.jsonl`: 18 measurements including effective viewport dimensions, overflow, and scrollbar gutter.
- `red-vitest.log`, `red-playwright.log`, and `red-playwright-input.log`: focused test output.

The baseline used headless Chromium on Fedora with classic scrollbar emulation and a nominal viewport height of 768 px. The 110% and 125% cases used reduced CSS viewports as layout equivalents. Native browser zoom, Windows, Edge, and Firefox were outside this run.
