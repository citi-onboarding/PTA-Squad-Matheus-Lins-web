# Green evidence - f12-history-load-raw-row (web)

Date: 2026-12-09. Windows, Node 26 with
`NODE_OPTIONS=--no-experimental-webstorage`; Vitest with `--maxWorkers=2`.

## Production changes

- `src/features/history-load/types/history-load.ts`: the issue schema gains
  `rawRow: z.string().nullable()`.
- `src/features/history-load/components/issue-list.tsx`: the issue dialog shows
  "Linha original" with `rawRow` when it is set, and "Valor original" with
  `originalValue` otherwise. The field already breaks long words.

## Same tests

```text
$ pnpm exec vitest run --maxWorkers=2 src/app/history-load-report.test.tsx src/features/history-load
      Tests  18 passed (18)

$ pnpm exec playwright test e2e/history-load-report.spec.ts --reporter=line
  6 passed (14.6s)

$ pnpm typecheck
$ tsc --noEmit
(no errors)

$ pnpm lint
$ eslint .
(no errors)
```

## Layout cycle found in the browser check (2026-12-09)

At 390 px the long `rawRow` (a CSV line without spaces) was cut at the
dialog's right edge: `break-words` could not break it, the field grew wider
than the dialog, and the page itself did not scroll, so the earlier check
passed.

- **Red:** the 390 px keyboard test compares the right edge of the line with
  the dialog's right edge. A first version (the field's own `scrollWidth`)
  still passed, because the field itself was wider than the dialog.

  ```text
  $ pnpm exec playwright test e2e/history-load-report.spec.ts -g "original line" --reporter=line
      Expected: <= 370.5
      Received:    457.6875
    1 failed
  ```

- **Green:** the dialog `Field` uses `wrap-anywhere` instead of `break-words`.

  ```text
  $ pnpm exec playwright test e2e/history-load-report.spec.ts --reporter=line
    6 passed (13.7s)
  $ pnpm exec vitest run --maxWorkers=2 src/app/history-load-report.test.tsx
        Tests  18 passed (18)
  ```

The browser check was rerun: the whole line wraps inside the dialog; overflow
0 and no axe violation at 390 and 1280 px.

## Review corrections (citi-review-change, 2026-12-09)

- B6: the Playwright issue now has a `rawRow` consistent with its
  `originalValue` (`894014;C9901;…`, 9 columns, the length that was cut before
  the layout fix).

  ```text
  $ pnpm exec playwright test e2e/history-load-report.spec.ts --reporter=line
    6 passed (14.5s)
  ```

- B5 (the web schema requires `rawRow`, so the backend ships first) is stated
  in the change summary and the pull request.

## Review fix: dialog title spacing (2026-12-10)

The review found the dialog title touching the "Motivo" field at every width.

- Red: `e2e/history-load-report.spec.ts` "F12 opens an issue with the keyboard
  and shows its original line at 390 px" gained a 12 px minimum gap check
  between the title and "Motivo": `Expected: >= 12, Received: 0`, `1 failed`.
- Green: `mt-4` on the issue dialog field list (`issue-list.tsx`, local to the
  feature; the shared `Modal` is unchanged): `6 passed`.

## Review fix: wrap the original row between fields (2026-12-10)

The PM's local check showed the row wrapping inside a date (`31/08` /
`/2025`), because `wrap-anywhere` breaks at any character.

- Red: `src/app/history-load-report.test.tsx` "opens a pending issue with its
  whole original line" now expects one `<wbr>` after each `;`:
  `expected to have a length of 8 but got +0`, `1 failed`.
- Green: the "Linha original" field adds `<wbr>` after each `;`; the copied
  text is unchanged, and `wrap-anywhere` still breaks a field longer than the
  dialog: `18 passed`.

## Review fix: same spacing in every file card (2026-12-10)

Found in the PM's local check; it came from #32 and the PM asked to fix it in
this change. At 1280 px the three cards share a row and stretch to the tallest
one, and each card spread the extra height between its rows.

- Red: `e2e/history-load-report.spec.ts` "F12 keeps the same spacing in every
  file card at 1280 px": row pitch from "Lidas" to "Descartadas" was
  `58, 68, 71` px, `1 failed`.
- Green: `content-start` on the file card (`file-block.tsx`): `7 passed`.
