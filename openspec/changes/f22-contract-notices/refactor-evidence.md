# F22 contract notices (web) — Refactor evidence

Run on 2026-12-09. Observable behavior unchanged.

## Changes

- **`components/handle-notice-dialog.tsx` (new):** the "Marcar aviso como
  tratado" dialog moved out of `contract-notices-page.tsx`, as
  `contact-dialog.tsx` does for churn contacts. The page keeps the list, the
  states and the messages.
- **`design.md`:**
  - D5 drops the `/contratos` link, which the spec does not ask for; the
    banner is the way to the page;
  - D6 records the dialog file.

## Commands and results

| Command                                                                             | Result                                   |
| ----------------------------------------------------------------------------------- | ---------------------------------------- |
| `pnpm exec vitest run src/app/contract-notices.test.tsx src/app/contracts.test.tsx` | `Tests 29 passed (29)`                   |
| `pnpm exec vitest run --maxWorkers=2`                                               | `Tests 717 passed (717)`                 |
| `pnpm typecheck`, `pnpm lint`                                                       | exit 0                                   |
| `pnpm build` then `pnpm exec playwright test e2e/contract-notices.spec.ts`          | `1 passed`                               |
| `openspec validate f22-contract-notices --strict`                                   | `Change 'f22-contract-notices' is valid` |
