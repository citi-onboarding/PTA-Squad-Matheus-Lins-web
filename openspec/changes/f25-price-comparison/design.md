## Context

Task #20 currently renders “Itens propostos” as editable item fieldsets in OrderReview. The official offline prototype places the comparison in the “Itens lidos” table with labelled mobile cards, a conditional price column, and the ERP total and notice below. Task #31 supplies the corresponding responsive workspace table.

## Goals / Non-Goals

**Goals:** Adapt the existing review in place and decode the advisory prices through the document endpoint.

**Non-Goals:** Create a separate review, persist PDF prices, calculate units or change confirmation payloads.

## Decisions

- Use the existing responsive DataTable from workspace-records and the existing Alert, StatusBadge, Input and Button controls. Reuse excerpts, item identifiers, review state and correction actions. A separate comparison table would duplicate the items and their context.
- Extend the existing Zod schema. Decode omitted additive fields as null for older servers and accept explicit nulls. Reject malformed present values. Requiring every new key immediately would break older deployments. Use the shared reais formatter for cents, with explicit delta signs.
- Compare units conservatively. Use recognized same-denomination labels, normalized like the backend proposal (casing, accents, spacing and punctuation, so "Un." reads as UN), and leave conversion and commercial alert computation to the backend. Unknown labels, even equal strings, do not establish compatibility. PM note: Backend #44 reports -7301 cents for R$ 1,49/metre versus R$ 74,50/50 m roll although normalized PRICE_DIFFERS is absent. Show the original pairs and suppress the raw highlight for incompatible or unknown units. An alert on another row, or even on the same row, cannot make unlike-denomination raw subtraction comparable.
- Keep the review under the current order confirmation gate. Keep the existing confirm mutation and order navigation. No ADR is needed for the feature-local presentation and backward-compatible decoding.

## Risks / Trade-offs

- Dense split-pane content → render the existing labelled cards at narrow widths and cover layout, focus and contrast with Playwright and axe.
- Mixed backend versions → use synthetic HTTP fixtures for current and legacy shapes. Independently verify Task #20 promotion to main before release.

## Migration Plan

No data migration. The Web can decode responses from either backend version. Revert the Web change independently if needed.
