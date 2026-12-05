## Context

See proposal.md - Why. The wide-screen results are a semantic `<table>`; the legal name cell holds the only link of the row. The 390 px cards wrap the whole card in that link.

## Goals / Non-Goals

**Goals:** the whole row receives pointer clicks; the row keeps its table semantics and one link.

**Non-Goals:** a shared row component for other tables; changing the cards.

## Decisions

### D1. Stretch the row's own link over the row with CSS

The row becomes the positioning context (`relative`) and the legal-name link draws a pseudo-element (`after:absolute after:inset-0`) over the whole row. A click anywhere on the row is a click on the real link, so keyboard focus, the accessible name, Ctrl+click, middle click, and "open in a new tab" keep working with no script.

Alternatives considered:

- `onClick` on `<tr>` with `navigate`: the row would not be focusable, keyboard users would still need the name link, and new-tab gestures would not work on the rest of the row.
- Wrapping each cell in its own link: one Tab stop and one announced link per cell, seven links per customer for screen readers.

### D2. Verify it in a real browser

jsdom has no layout, so a click on another cell cannot reach the stretched link there. The click-anywhere scenario is a Playwright test; a component test checks that each row has exactly one link named by the legal name.

## Risks / Trade-offs

- [A future interactive control inside a row would sit under the stretched link] → such a control must be raised above it (`relative z-10`); none exists today.
- [Text selection inside the row now starts a click on the link] → the same trade-off the cards already make.

## Migration Plan

Not applicable: CSS only, no data or API. Rollback is reverting the classes.
