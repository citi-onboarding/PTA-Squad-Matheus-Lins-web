# Red evidence - f24-document-forward (web)

Date: 2026-12-09. Windows, Node 26 with
`NODE_OPTIONS=--no-experimental-webstorage`; Vitest with `--maxWorkers=2`.
The API is simulated with MSW (Vitest) and `page.route` (Playwright).

## Vitest

```text
$ pnpm exec vitest run --maxWorkers=2 src/app/document-forwarding.test.tsx src/features/document-forwarding
     × lists every received document with its file, summary, forwarder, date, and note
     × says nothing was received when the inbox is empty
     × offers Tentar de novo when the inbox fails and lists after the retry
     × shows the menu item to finance
     × shows the menu item to manager
     × hides the menu item from seller and refuses the page without asking the API
     × hides the menu item from admin and refuses the page without asking the API
 FAIL  src/features/document-forwarding/__tests__/forward-block.test.tsx
Error: Failed to resolve import "../components/forward-block" from "src/features/document-forwarding/__tests__/forward-block.test.tsx". Does the file exist?
 Test Files  2 failed (2)
      Tests  7 failed (7)
```

Failure reasons: the route `/documentos/recebidos` and its menu item do not
exist (the not-found page shows instead of the list, the empty state, the
error, or the access message), and the forward block component does not
exist, so its 8 tests cannot load.

## Playwright

`pnpm test:e2e` builds with `pnpm typecheck && vite build`, and the typecheck
fails on the missing block module. For this Red only, the portal was built
with `pnpm exec vite build` and served with `pnpm exec vite preview --host
127.0.0.1 --port 4173 --strictPort`, which Playwright reuses outside CI:

```text
$ pnpm exec playwright test e2e/document-forwarding.spec.ts --reporter=line
    Error: locator.focus: Test timeout of 30000ms exceeded.        (390 px: no menu item)
    Error: expect(locator).toHaveCount(expected) failed            (768 px)
    Locator:  getByRole('list', { name: 'Documentos recebidos' }).getByRole('listitem')
    Expected: 2
    Received: 0
    Error: expect(locator).toHaveCount(expected) failed            (1280 px)
  3 failed
```

The forward block has no route until it is fitted into the #20 triage detail
(web PR #21), so its keyboard path is covered in Vitest ("forwards with the
keyboard only"); its Playwright check comes with that fitting.
