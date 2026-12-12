# Change Documentation

This directory holds the living documentation for each shipped feature or
change in this project.

Each file describes the current state of a change — not a changelog of what
happened over time, but a snapshot of what exists and how it works, kept up
to date as the change evolves.

## How to create a new change doc

1. Copy `docs/templates/change.md` into this directory.
2. Rename it to match the OpenSpec `change-id` for this change (same
   identifier used in `openspec/changes/`).
3. Fill in the front matter and all required sections (`Objective`,
   `Change made`, `Resulting behavior`, `Impact`, `Validations executed`,
   `Related artifacts`). `Usage` and `Implementation notes` are optional.
4. The doc is created or updated within the same branch/PR as the change
   itself, finalized during Consolidation — after tests pass and
   `openspec validate --strict` succeeds — not written after the fact in a
   separate PR.
5. If this change also produced an architectural decision that meets the ADR
   trigger criteria (see `docs/adr/README.md`), open a corresponding
   `docs/adr/NNNN-*.md` and reference it via `related_adrs` in this doc's
   front matter. Most changes won't need one — that's expected, not a gap.
6. Open a Pull Request for team review.
7. After merge, update the table below.

## Index

| Change ID                                                       | Title                                                              | Status      | Related ADRs                                                  |
| --------------------------------------------------------------- | ------------------------------------------------------------------ | ----------- | ------------------------------------------------------------- |
| [customer-lookup-scrollbar](customer-lookup-scrollbar.md)       | Portal scrollbars follow Midnight Radiance 2                       | in-progress | [0003](../adr/0003-midnight-radiance-2.md)                    |
| [f08-finance-approval](f08-finance-approval.md)                 | Forward to finance, the finance queue, and the decision            | in-progress | —                                                             |
| [f01-admin-landing](f01-admin-landing.md)                       | F01 administrator landing correction                               | in-progress | —                                                             |
| [f25-price-comparison](f25-price-comparison.md)                 | Compare PDF and ERP prices during order triage                     | in-progress | [0003](../adr/0003-midnight-radiance-2.md)                    |
| [f28-seller-high-risk](f28-seller-high-risk.md)                 | High-risk customers on the seller's home screen                    | in-progress | —                                                             |
| [f10-team-orders](f10-team-orders.md)                           | Pedidos da equipe for the manager and finance                      | in-progress | —                                                             |
| [f15-monthly-revenue](f15-monthly-revenue.md)                   | Monthly revenue evolution on the dashboard                         | in-progress | —                                                             |
| [order-cancellation](order-cancellation.md)                     | Seller cancels a draft or credit-blocked order - portal screens    | in-progress | —                                                             |
| [f24-finance-document-pdf](f24-finance-document-pdf.md)         | Documentos recebidos opens the PDF of each item                    | in-progress | —                                                             |
| [f18-document-triage](f18-document-triage.md)                   | Triage screen with human review for order and contract PDFs        | in-progress | [0005](../adr/0005-files-through-the-shared-api-transport.md) |
| [f12-history-load-raw-row](f12-history-load-raw-row.md)         | Carga do histórico shows the original row of each issue            | in-progress | —                                                             |
| [dashboard-brazilian-date](dashboard-brazilian-date.md)         | Brazilian date entry on the commercial dashboard                   | in-progress | —                                                             |
| [f22-contract-notices](f22-contract-notices.md)                 | Contract notices banner and page                                   | in-progress | —                                                             |
| [f24-document-forward](f24-document-forward.md)                 | Out-of-standard documents: forward block and Documentos recebidos  | in-progress | —                                                             |
| [admin-users-and-sync-history](admin-users-and-sync-history.md) | User administration and ERP sync history                           | in-progress | —                                                             |
| [f13-commercial-dashboard](f13-commercial-dashboard.md)         | Commercial dashboard: the week's revenue and the overdue customers | in-progress | [0004](../adr/0004-midnight-radiance-2-in-the-portal.md)      |
| [f12-history-load-report](f12-history-load-report.md)           | Carga do histórico for the administrator                           | in-progress | —                                                             |
| [midnight-radiance-2-base](midnight-radiance-2-base.md)         | Move the portal to Midnight Radiance 2                             | in-progress | [0004](../adr/0004-midnight-radiance-2-in-the-portal.md)      |
| [f27-churn-risks](f27-churn-risks.md)                           | Clientes em risco and the churn risk on the customer record        | in-progress | —                                                             |
| [f21-contracts](f21-contracts.md)                               | Contracts page with the notice state, for the manager              | in-progress | —                                                             |
| [f03-customer-refresh](f03-customer-refresh.md)                 | Refresh the customer record from the ERP                           | in-progress | —                                                             |
| [f09-order-tracking](f09-order-tracking.md)                     | Meus pedidos, the order detail, and the customer's portal orders   | in-progress | —                                                             |
| [f07-order-submission](f07-order-submission.md)                 | Send the order to the ERP from the order screen                    | in-progress | —                                                             |
| [fix-customer-row-link](fix-customer-row-link.md)               | A click anywhere on a customer result row opens the record         | in-progress | —                                                             |
| [f05-order-builder](f05-order-builder.md)                       | Build an order on the new order screen with the credit limit block | in-progress | —                                                             |
| [fix-stale-session-401](fix-stale-session-401.md)               | A late 401 must not end a newer session                            | in-progress | —                                                             |
| [f04-customer-portal](f04-customer-portal.md)                   | Portal structure and customer search and record screens            | in-progress | [0002](../adr/0002-spacing-tokens-outside-tailwind-theme.md)  |
| [f01-login](f01-login.md)                                       | Sign-in page and protected routes in the portal                    | in-progress | —                                                             |

<!--
Add one row per change doc.
Possible status values: in-progress · shipped · deprecated
Leave "Related ADRs" as — when the change didn't meet the ADR trigger criteria.
-->
