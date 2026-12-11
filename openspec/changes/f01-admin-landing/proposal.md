## Why

Sprint 3 F01 (Must, due 2026-12-11) completes the administrative landing flow for US-001 (PRD §4.2). Administrators currently land on a placeholder even though the account list is available.

## What Changes

- Open the existing user administration page after normal admin sign-in and redirect the legacy entry point to it.
- Remove the obsolete menu link and placeholder. Retain the three administrative destinations.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth` — Administrator landing and role-gated navigation. The current contract is in [f01-login](../f01-login/specs/auth/spec.md), since it has not been consolidated.

## Impact

This Web-only change updates routing, role-home selection, navigation, and their tests. The existing v2 administration screens and other roles' home pages stay in place. The session and role gates and API authorization (RN-08) remain in effect. API contracts, dependencies, Mobile, Backend, data, and integrations are out of scope.
