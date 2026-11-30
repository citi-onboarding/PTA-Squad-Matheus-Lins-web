## Why

US-004 requires visibly dependable customer and credit information. F04 improves the presentation of this record at narrow and wide viewports.

## What Changes

- Specify the confirmed customer fields and actions in the PRD using synthetic fixtures (US-004, RN-01, RN-02, RN-08, RN-13, RN-20).
- Preserve the stakeholder-confirmed record header, commercial and ERP attributes, risk panel, overdue titles, portal order history, financial summary and three action affordances.
- Preserve supplied sync information and refresh feedback where applicable (US-002, US-003).
- Use the supplied official active, high-risk desktop capture as the primary F04 proposal reference. Record unobserved states and narrow source parity separately.
- Search implementation, real ERP refresh, order creation, triage upload and processing, native routes, authentication and API work are outside this change.

## Capabilities

### New Capabilities

- `customer-lookup`: Customer Record Redesign

### Modified Capabilities

None.

## Impact

The portal gains a responsive presentation of supplied customer facts. API contracts, permissions, financial rules and ERP access have no changes in scope. Use synthetic data throughout review and evidence collection.

[Task](../../../docs/tasks/customer-lookup/task.md) · [ADR 0001](../../../docs/adr/0001-midnight-radiance.md)
