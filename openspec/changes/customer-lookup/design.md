## Context

The official desktop captures were supplied and inspected. The screen index confirms the scope and the customer list confirms the entry context. The active, high-risk customer capture is the visual proposal’s functional reference. The PRD supplies additional requirements beyond this captured example. See [task](../../../docs/tasks/customer-lookup/task.md), [design system](../../../DESIGN.md) and [ADR 0001](../../../docs/adr/0001-midnight-radiance.md).

## Goals / Non-Goals

**Goals**

- Redesign the web customer record at 390 CSS px and wide desktop using approved visual contracts and synthetic fixtures.
- Retain the PRD-confirmed fields, status, risk, overdue receivables and supplied action states. Track the source of each behavior.
- Compare the completed record with the original wireframe or Product-approved substitute before full screen acceptance.

**Non-Goals**

- Production data integration, authentication, permission enforcement and financial calculation.
- Additional screens, native customer record routing and additional themes.

## Decisions

- Compose fixture-backed presentation in the portal customer capability using `commercial-workspace` primitives. Keep business labels and action eligibility mapping in the feature. SSR and endpoint changes are outside this delivery.
- Show the confirmed business fields and retain the same information at 390 CSS px and wide desktop. Consume supplied monetary values, statuses, dates, churn and action eligibility. Visual clamping applies only to the progress indicator.
- Derive field order, complete navigation, action placement and full acceptance from a field/action/state/flow comparison once Product provides the original or an approved substitute. Use the supplied captures for the active case and the PRD for additional requirements.

## Confirmed record inventory

| Region             | Confirmed content                                                                                                                                                                                                                                                                                 |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Header             | Clientes breadcrumb, customer name, status badge, customer code and CNPJ.                                                                                                                                                                                                                         |
| Commercial details | Segment, city and state, seller, and ERP status.                                                                                                                                                                                                                                                  |
| Risk               | Risk message, band badge, last purchase date and calculation date.                                                                                                                                                                                                                                |
| Collections        | The captured empty state reads “Nenhum título vencido.” Populated titles retain value, due date and days past due (US-004).                                                                                                                                                                       |
| Portal orders      | Customer orders section. Order number, date, status and amount. The captured row is #1033, 13/11/2026, Recusado, R$ 3.594,00.                                                                                                                                                                     |
| Financial summary  | Prominent available credit and a visual usage indicator. Breakdown includes credit limit, outstanding balance, overdue balance and the same displayed available amount. Consume all amounts as supplied.                                                                                          |
| Actions            | Atualizar do ERP, Novo pedido and Subir documento na triagem. The breadcrumb returns to Clientes. Refresh sits beside the supplied record timestamp. The other two actions sit with the financial panel. The exact navigation behavior of order creation and triage requires additional evidence. |

Wide desktop places the financial summary alongside the main record. At 390 CSS px the content reflows into one column with labelled records and reachable actions. Reuse the redesigned commercial foundation and approved Midnight Radiance tokens. The standalone demonstration remains a component catalog. Use the redesigned foundations as the component catalog. The actual screen is the primary F04 proposal. Keep the prototype toolbar and US/RN overlays as reference metadata. The shell retains the DistriLux brand, ERP sync indicator, signed-in user and role, and the seller menu context. Other destinations remain outside the visual implementation scope.

## Source evidence

- `01-indice-telas.png` lists the PRD §10.1 screens and explains that the wireframe carries information, flows, rules and states. Its role, viewport and ERP simulation controls are prototype tooling.
- `02-listagem-clientes-desktop.png` shows the seller portfolio, search by name/code/CNPJ, high-risk notice and the customer row entry under Clientes. The listing is navigation context.
- `03-ficha-cliente-desktop-risco-alto.png` shows example customer C0016, active in both contexts, ERP record data dated 19/11/2026 at 14:02, and the high-risk explanation with 02/09/2026 as last purchase and 16/11/2026 as calculation date. The explanatory note identifies the risk as illustrative and says the production risk comes from the team model. The refresh annotation is US-003, the risk annotations are US-004/US-026/RN-20, the collections annotation is US-004, and the available limit annotation is RN-01. The fixture displays R$ 52.000,00 limit, R$ 10.520,38 outstanding, R$ 0,00 overdue and R$ 41.479,62 available.

Use `/clientes/C0016` as the proposal’s fixture entry for route-level verification. It is a proposed portal path. The capture shows the customer selected within the prototype’s Clientes context.

## Risks / Trade-offs

- Keep platform checks separate. An automated accessibility scan covers only detectable rules, so establish keyboard, assistive technology and real viewport evidence in addition to automated checks.
- Use paired reviews for token updates. Revisions must remain reproducible from committed files. Deferred package or build decisions follow ADR 0001.
- The source does not show the original 390 px rendering, a populated overdue list, other customer statuses, missing risk, empty orders, access denial or refresh and ERP outage transitions. Capture-based parity remains unverified for those cases. The PRD confirms the blocked/inactive restriction, populated overdue fields, portfolio visibility and stale-data behavior. No extra workflow follows from an annotation alone.

## Requirement traceability

| Requirement  | Reference                          | Evidence target                                                                                         |
| ------------ | ---------------------------------- | ------------------------------------------------------------------------------------------------------- |
| CR-01        | US-004, RN-01, RN-13 and PRD §10.1 | Customer and credit fields from fixtures                                                                |
| CR-02        | US-004, RN-02 and RN-08            | Status, supplied action availability and denied state                                                   |
| CR-03        | US-002, US-004 and RN-20           | Overdue titles, risk and last successful sync                                                           |
| CR-04        | PRD §§8 and 10, F04 handoff        | 390 px and desktop content parity, keyboard and axe                                                     |
| Context only | US-003 Should, US-004, RN-08       | Search, portfolio enforcement and refresh remain product references. Actual behaviors are out of scope. |
| Pending      | PRD §§10 and 13.1                  | Narrow original, alternate states and unobserved action transitions                                     |
