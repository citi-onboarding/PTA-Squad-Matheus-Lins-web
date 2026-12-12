## Why

Task #46 (F04, US-004) addresses native scrollbars that stand out from Midnight Radiance 2 when the portal has less space.

## What Changes

- Give page, navigation, table, and dialog scrollbars a consistent appearance when scrolling is needed.
- Keep overflowing content reachable by keyboard and mouse wheel.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `customer-lookup`: Define scrollbar appearance and access to overflowing content across the customer portal.

## Impact

The shared stylesheet provides the styling, with a sidebar spacing adjustment only if measurements show it is needed. Customers can continue reaching all controls at reduced viewport sizes. API contracts and role permissions (RN-08) are unaffected. No new dependencies.
