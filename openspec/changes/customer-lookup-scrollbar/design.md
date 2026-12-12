## Context

The desktop menu has a viewport-relative height and vertical overflow. Workspace dialogs and table wrappers can also scroll independently.

## Goals / Non-Goals

Apply a shared scrollbar style using ADR-0003 tokens while preserving scroll behavior and layout breakpoints.

## Decisions

- Use a thin standard scrollbar with an opaque canvas track to make contrast predictable over glass and other surfaces. Use control-border for the thumb and text-secondary for fallback hover.
- Include a rounded WebKit fallback. Where the standard properties take precedence, the browser controls the thumb shape and hover rendering.
- At 1280 × 768 CSS px both roles fit. With a 768 px baseline height, the manager menu exceeds its client height by 1 px at the 1280 and 1366 width equivalents of 125% zoom, versus 53 px at the 1024 equivalent. Reduce the desktop menu gap minimally to remove the 1 px overflow and preserve scrolling in the shorter layout.

## Risks / Trade-offs

Classic scrollbars consume layout space. Measure the sidebar and check access to its last controls at reduced heights. Record viewport equivalents separately from actual zoom and report the browsers exercised.
