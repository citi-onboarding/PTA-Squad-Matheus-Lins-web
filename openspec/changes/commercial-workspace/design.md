## Context

This foundation work is independent of the missing customer wireframe. See [task](../../../docs/tasks/commercial-workspace/task.md), [design system](../../../DESIGN.md) and [ADR 0001](../../../docs/adr/0001-midnight-radiance.md).

## Goals / Non-Goals

**Goals**

- Midnight Radiance semantic tokens and the reusable catalog in DESIGN.md, including desktop or native layout, interactive states, and loading, empty, error, offline and permission-denied presentations.
- Accessibility, synthetic fixtures, automated scenarios and platform-specific visual evidence.

**Non-Goals**

- Production data integration, authentication, permission enforcement and financial calculation.
- Additional screens, native customer record routing and additional themes.

## Decisions

- Use concrete imports under `src/shared`, HTML semantics and Tailwind 4. Compose navigation in `src/app` when approved routes are available. Use sample composition or a test harness to exercise layout. After F01 made `/` the role home redirect, the requester approved serving the fixture-only catalog at the public `/design-system` route, outside the session layout (2026-11-30).
- Project the pinned mobile JSON snapshot to CSS theme variables. Verify digest, source revision and deterministic generation as described by ADR 0001. Keep semantic names consistent even where platform units differ.
- Use selective Radix for focus and keyboard patterns such as Modal and Tabs after dependency approval. Preserve HTML semantics for controls and wide tables and use labelled records for narrow content.
- Use local fixture examples for the header, sidebar, navigation, mobile action bar and state contracts. The mobile action bar stays optional according to the host flow.

## Risks / Trade-offs

- Keep platform checks separate. An automated accessibility scan covers only detectable rules, so establish keyboard, assistive technology and real viewport evidence in addition to automated checks.
- Use paired reviews for token updates. Revisions must remain reproducible from committed files. Deferred package or build decisions follow ADR 0001.

## Requirement traceability

| Requirement | Reference                               | Evidence target                                                              |
| ----------- | --------------------------------------- | ---------------------------------------------------------------------------- |
| CW-01       | Approved DESIGN.md, F04, PRD §§8 and 10 | Token projection, role variants and contrast                                 |
| CW-02       | DESIGN.md component contracts           | Button, Input, Tabs, Toast                                                   |
| CW-03       | PM states, F04, PRD §8                  | LoadingIndicator, Alert, empty, error, offline, denied                       |
| CW-04       | RN-13, DESIGN.md                        | Card, ResponsiveTable, StatusBadge, CreditLimitCard, Timeline and action bar |
| CW-05       | PRD §8 and DESIGN.md                    | Layout, Modal, keyboard, motion and text size                                |
