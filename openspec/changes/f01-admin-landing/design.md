## Context

See [proposal.md](proposal.md). Session validation wraps the internal router and role checks gate individual routes. The sign-in and root flows share the role-home map.

## Goals / Non-Goals

**Goals:** Route administrators to the existing user administration page and preserve session and role checks on the legacy entry.

**Non-Goals:** Changes to authorization rules, sign-in return-path handling, or the administration screens.

## Decisions

- Put a replace redirect inside the existing admin role guard. A route-level redirect outside the guard would change what other roles see at the legacy URL. Replacing the history entry keeps browser Back from reopening the redirect.
- Update the shared ADMIN destination so normal sign-in and root navigation go directly to the final URL. Routing the default flow through the legacy URL would add a navigation.
- Remove the obsolete menu item and its unused placeholder and helper. Retain the existing v2 screens and links.

## Risks / Trade-offs

- A misplaced redirect could bypass the legacy route's denial or lose the sign-in return path. Cover both signed-in roles and visitors with the real router.
- The legacy URL remains a supported entry point. It does not require a deployment migration.
