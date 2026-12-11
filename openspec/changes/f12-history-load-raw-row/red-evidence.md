# Red evidence - f12-history-load-raw-row (web)

Date: 2026-12-09. Windows, Node 26 with
`NODE_OPTIONS=--no-experimental-webstorage`; Vitest with `--maxWorkers=2`.

## Tests

- `src/app/history-load-report.test.tsx`: the issue fixtures gained
  `rawRow: null`; row 11 gained the task line
  `894010;C9999;40480;3/3;100,00;02/01/2025;01/04/2025;;Em aberto`.
  - New: "opens a pending issue with its whole original line instead of the
    field value (F12 #33)".
  - The #32 test "opens an issue with its row, reason, and original value"
    now also checks that an issue without `rawRow` shows no "Linha original".
- `e2e/history-load-report.spec.ts`: row 14 gained a long `rawRow`; the
  keyboard test now runs at 390 px and expects "Linha original", the line,
  no horizontal scroll and no axe violation.

## Vitest

```text
$ pnpm exec vitest run --maxWorkers=2 src/app/history-load-report.test.tsx
     × opens a pending issue with its whole original line instead of the field value (F12 #33)
TestingLibraryElementError: Unable to find an element with the text: Linha original.
      Tests  1 failed | 17 passed (18)
```

## Playwright

```text
$ pnpm exec playwright test e2e/history-load-report.spec.ts --reporter=line
    Error: expect(locator).toContainText(expected) failed
    Expected substring: "Linha original"
    Received string:    "Linha 14 de titulos.csvMotivoCliente não está no ERPTratamentoPendenteValor originalC9901Valor corrigidoNão registradoFechar"
  1 failed
  5 passed
```

Both fail because the dialog shows only "Valor original".
