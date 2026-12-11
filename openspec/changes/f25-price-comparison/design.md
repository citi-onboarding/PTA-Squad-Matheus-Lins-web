## Context

Task #20 currently renders “Itens propostos” as editable item fieldsets in OrderReview. The official offline prototype places the comparison in the “Itens lidos” table with labelled mobile cards, a conditional price column, and the ERP total and notice below. Task #31 supplies the corresponding responsive workspace table.

## Goals / Non-Goals

**Goals:** Adapt the existing review in place and decode the advisory prices through the document endpoint.

**Non-Goals:** Create a separate review, persist PDF prices, calculate units or change confirmation payloads.

## Decisions

- Use the existing responsive DataTable from workspace-records and the existing Alert, StatusBadge, Input and Button controls. Reuse excerpts, item identifiers, review state and correction actions. A separate comparison table would duplicate the items and their context.
- Extend the existing Zod schema. Decode omitted additive fields as null for older servers and accept explicit nulls. Reject malformed present values. Requiring every new key immediately would break older deployments. Use the shared reais formatter for cents, with explicit delta signs.
- Leave units to the API (PM decision of 2026-12-11, RN-19). The backend converts the printed price to the ERP unit with the rule it already uses for quantities and the alert, and returns a null difference when units cannot be compared. The review highlights whatever nonzero difference it receives and, when `metresPerRoll` is present, shows the conversion so the seller still recognizes the printed price. An earlier version copied the backend unit table to hide a raw difference across units; one rule in one place keeps the screen and the alert in agreement.
- Keep the review under the current order confirmation gate. Keep the existing confirm mutation and order navigation. No ADR is needed for the feature-local presentation and backward-compatible decoding.

## Risks / Trade-offs

- Dense split-pane content → render the existing labelled cards at narrow widths and cover layout, focus and contrast with Playwright and axe.
- Mixed backend versions → use synthetic HTTP fixtures for current and legacy shapes. Independently verify Task #20 promotion to main before release.

## Migration Plan

No data migration. The Web can decode responses from either backend version. Revert the Web change independently if needed.
