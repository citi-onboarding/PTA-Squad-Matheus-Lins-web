# Green evidence - f24-document-forward (web)

Date: 2026-12-09. Windows, Node 26 with
`NODE_OPTIONS=--no-experimental-webstorage`; Vitest with `--maxWorkers=2`.

## Production changes

- Feature `src/features/document-forwarding/`: Zod types of the backend
  contract, `forwardDocument` and `listInbox`, the inbox query and the forward
  mutation, the Portuguese texts (`document-forward-view.ts`), `ForwardBlock`
  and `ReceivedDocumentsPage`.
- App layer: the `received-documents` page for FINANCE and MANAGER in
  `role-access.ts`, the "Documentos recebidos" menu item, the
  `/documentos/recebidos` route (`received-documents-routes.tsx`).
- MSW defaults: an empty inbox.

## Tests updated because the menu and the role table grew

- `src/features/auth/__tests__/role-access.test.ts`: the matrix gained the
  `received-documents` row (the typecheck requires every page).
- `src/app/customer-portal.test.tsx`: the manager's and finance's menu items
  gained "Documentos recebidos".

## Same tests

```text
$ pnpm exec vitest run --maxWorkers=2 src/app/document-forwarding.test.tsx src/features/document-forwarding
 Test Files  2 passed (2)
      Tests  15 passed (15)

$ pnpm exec playwright test e2e/document-forwarding.spec.ts --reporter=line
  3 passed (10.3s)
```

The Playwright run used the normal web server (`pnpm build`, which runs the
typecheck, then `pnpm preview`).

## Whole suite and static checks

```text
$ pnpm typecheck
$ tsc --noEmit
(no errors)

$ pnpm lint
$ eslint .
(no errors)

$ pnpm exec prettier --check src e2e
All matched files use Prettier code style!

$ pnpm exec vitest run --maxWorkers=2
 Test Files  63 passed (63)
      Tests  719 passed (719)
```

The first full run had 2 failures, both in the menu test of
`customer-portal.test.tsx` (the new item for the manager and finance); the
test was updated as listed above.
