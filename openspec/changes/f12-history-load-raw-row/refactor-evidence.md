# Refactor evidence - f12-history-load-raw-row (web)

Date: 2026-12-09. No production or test change: the change is one schema field
and one condition in the dialog, reusing the existing `Field`.

```text
$ pnpm exec vitest run --maxWorkers=2 src/app/history-load-report.test.tsx src/features/history-load
      Tests  18 passed (18)
```
