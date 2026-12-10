# F22 contract notices (web) — Green evidence

Run on 2026-12-09 (Windows, Node 26 with
`NODE_OPTIONS=--no-experimental-webstorage`).

## Implementation

All in the `contracts` feature (design D1):

- **`types/contract-notice.ts`:** Zod schemas for the queue and the 201
  answer, and the 500-character note limit.
- **`api/contract-notices.ts`:** `listContractNotices`, and
  `handleContractNotice`, which sends `{ note }` only when the trimmed note is
  not blank, otherwise `{}`.
- **`queries/contract-notice-queries.ts`:**
  - one query `["contract-notices", session]`, enabled only for the manager,
    with `staleTime` 60 s;
  - a mutation that removes the handled contract from the cache and
    invalidates it;
  - a reload for the 409.
- **`components/contract-notice-banner.tsx`:** the `warning` `Alert` with the
  count and "Ver avisos". `portal-layout.tsx` renders it after
  `ErpDownBanner`.
- **`components/contract-notices-page.tsx`:**
  - the `DataTable` "Avisos de contrato" (Cliente, Número, Data limite,
    Situação, with the #21 label and tone);
  - the loading, empty, error and retry states;
  - the `Modal` "Marcar aviso como tratado", with the note and the live limit
    error;
  - the confirmation `Toast`, the 409 `Alert` with a reload, and the error
    inside the dialog;
  - after a handling, the focus returns to the page heading.
- **`lib/contract-view.ts`:** `noticeCountText`. ESLint
  `react-refresh/only-export-components` refused it in the banner file.
- **`routes/contract-routes.tsx` and `router.tsx`:** `ContractNoticesRoute` at
  `/contratos/avisos`, under `RequireRole page="contracts"`.
- **`shared/testing/msw/handlers.ts`:** the default empty queue.

## Test correction during Green

"keeps the notice and shows an error when handling fails" looked for the list
while the dialog was open. Radix hides the rest of the page from assistive
technology, so `findByRole("list")` cannot see it. The test now closes the
dialog with Escape before checking that the notice stays. The scenario is
unchanged.

## Commands and results

| Command                                                                                          | Result                                                |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| `pnpm exec vitest run src/app/contract-notices.test.tsx`                                         | `Tests 14 passed (14)`                                |
| `pnpm exec vitest run src/app/contract-notices.test.tsx src/app/contracts.test.tsx`              | `Tests 29 passed (29)`                                |
| `pnpm exec vitest run --maxWorkers=2`                                                            | `Test Files 62 passed (62)`, `Tests 717 passed (717)` |
| `pnpm typecheck`, `pnpm lint`                                                                    | exit 0                                                |
| `pnpm build` then `pnpm exec playwright test e2e/contract-notices.spec.ts e2e/contracts.spec.ts` | `4 passed`                                            |

## Layout defect (task 5.1)

- **`contract-notices-page.tsx`:**
  - the `DataTable` uses `tableFrom="xl"`, so the labelled cards serve every
    width below 1280 px, as `/contratos` does for wide tables;
  - the number, deadline, state badge and action are wrapped in
    `whitespace-nowrap`. The customer name still wraps.

| Command                                                                    | Result                                                                                                   |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `pnpm build` then `pnpm exec playwright test e2e/contract-notices.spec.ts` | `3 passed`                                                                                               |
| `pnpm exec vitest run src/app/contract-notices.test.tsx`                   | `Tests 14 passed (14)`                                                                                   |
| `pnpm lint`                                                                | exit 0                                                                                                   |
| Local API check (fictional data) at 390, 768, 1280 px                      | horizontal overflow `0` at each width; cards at 390 and 768 px, a table on one line per field at 1280 px |

## Review corrections (tasks 6.3 and 6.4)

- **`contract-notice-banner.tsx`:** receives `sessionKey` and `isManager`.
  **`portal-layout.tsx`** (the `src/app` layer) reads the session and passes
  them, so no feature imports the `auth` feature any more.
- **`contract-notices-page.tsx`:** a 403 for the queue shows "Você não tem
  acesso a esta página" with no retry.
- **`handle-notice-dialog.tsx`:** reads `handledAt` with `parseAbsolute`.
- **The 400 message was dropped** (owner decision, 2026-12-09). The portal
  blocks notes over 500 characters before sending, so the API's 400 is not
  reachable. The task row, the spec and the test were updated accordingly.

| Command                                                                                            | Result                 |
| -------------------------------------------------------------------------------------------------- | ---------------------- |
| `pnpm exec vitest run --maxWorkers=2 src/app/contract-notices.test.tsx src/app/contracts.test.tsx` | `Tests 31 passed (31)` |
| `pnpm build` then `pnpm exec playwright test e2e/contract-notices.spec.ts e2e/contracts.spec.ts`   | `6 passed`             |
| `pnpm typecheck`, `pnpm lint`, `npx prettier --check .`                                            | exit 0                 |
| `grep -rn "@/features/auth" src/features` outside `src/features/auth`                              | no match               |
