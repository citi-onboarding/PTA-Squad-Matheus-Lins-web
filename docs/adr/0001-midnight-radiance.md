---
title: ADR-0001
status: accepted
date: 2026-11-28
owners: []
tags: [f04, design-system, tokens]
supersedes: null
superseded_by: null
---

# 0001: Adopt Midnight Radiance across the portal and manager app

## Context

PRD section 10 assigns the visual system to the team. The existing boilerplates use Tailwind 4 with Vite on web and NativeWind 4 with Tailwind 3 on mobile. Accessibility, platform semantics and independent builds matter more than sharing rendering code. The squad and manager approved Midnight Radiance. The requester approved the technical approach for F04 on 2026-11-28. Package entry remains subject to the repository approval process.

## Decision

- Use owned reusable components. Web uses semantic React markup and Tailwind, with Radix primitives for complex keyboard and focus interactions where justified. Mobile uses React Native and NativeWind with existing providers, safe areas and navigation boundaries.
- Use Midnight Radiance with `#FFD800` for primary emphasis, Manrope for headings and key displays, Inter for reading and controls, and Lucide for matching iconography.
- Keep `src/styles/tokens.json` in mobile canonical. Store its exact bytes as the web snapshot and record the mobile Git commit, path and SHA-256 of those bytes. Generate the web Tailwind 4 projection deterministically and check regeneration and the snapshot digest locally in web CI. Mobile continues consuming its JSON through `tailwind.config.js` and TypeScript. Normalize units only in platform adapters.
- Coordinate token changes through linked PRs. The web PR pins the mobile revision. Reviewers verify the committed mobile file matches the recorded digest before accepting the web update. Local CI checks its pinned snapshot and projection without fetching the sibling project. Builds use their own checkout. Track mismatched revisions during rollout and keep both clients on an agreed revision before closing the change.
- Audit Radix and platform Lucide packages for version, peer dependencies, license and scope before approval. Expo already provides the font loader and SVG support. Favor local font assets, document licenses and required weights, and verify startup and fallback. Use this ADR and a dependency review to authorize any lockfile change. Do not migrate Tailwind or change native tooling for F04.
- Revert the consuming PR and its snapshot and generated projection together if rollout fails. Coordinate reverting the corresponding mobile revision or moving both clients to a prior accepted token revision. Revert packages and lockfiles with the change when they were introduced solely by it. Restore native assets or configuration together with their compatible native build if affected.

## Consequences

### Positive

- One reviewed definition for color, typography, spacing, radius and motion with independent builds and platform-appropriate behavior.
- Selective dependencies and owned APIs preserve the existing architecture and testing tools.

### Negative

- The team maintains separate adapters and component implementations and coordinates paired PRs.
- A snapshot integrity check verifies the pinned file. Comparing against an upstream revision remains a PR responsibility. Operating-system rendering, font loading and accessibility require platform verification.

## Alternatives considered

- **Separate hand-edited themes.** Easy to start, with no reliable drift detection.
- **Shared UI package or universal framework.** More code reuse, with bundler integration and a larger deployment and accessibility surface across separate boilerplates.
- **Web suite or registry.** shadcn/ui, React Aria and HeroUI offer more ready-made behavior. The selective Radix approach reduces copied code and the theming work associated with a pre-styled suite.
- **Additional native component suite.** React Native Reusables and React Native Paper offer broader coverage. Native primitives and current providers cover the initial scope with fewer dependencies and theme adaptations.

## References

- [Approved visual contracts](../../DESIGN.md) and [commercial-workspace proposal](../../openspec/changes/commercial-workspace/proposal.md).
- [Companion mobile ADR location](https://github.com/citi-onboarding/PTA-Squad-Matheus-Lins-Mobile/blob/develop/docs/adr/0001-midnight-radiance.md), available after the companion PR merges.
- [Radix accessibility](https://www.radix-ui.com/primitives/docs/overview/accessibility), [Tailwind theme variables](https://tailwindcss.com/docs/theme), [NativeWind](https://www.nativewind.dev/docs/getting-started/installation) and [Lucide packages](https://lucide.dev/packages).
