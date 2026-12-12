## Purpose

Make scrolling consistent and accessible across the customer portal when available viewport space is reduced.

## ADDED Requirements

### Requirement: Portal scrollbars match Midnight Radiance 2

For F04 (US-004, RN-08), visible scrollbars on the page, role navigation, tables, and dialogs MUST use the design-system palette with at least 3:1 contrast between the thumb and its track. Scrollable content MUST remain reachable by keyboard and mouse wheel.

#### Scenario: Scrollbar styling and input on overflowing surfaces

- **WHEN** available space requires scrolling on a portal page or inside its navigation, table, or dialog
- **THEN** its scrollbar is thin in supporting browsers and its thumb has at least 3:1 contrast against the track
- **AND** keyboard and mouse wheel scrolling can reach the overflowing content

#### Scenario: Sidebar fits the reference desktop viewport

- **WHEN** a manager or admin opens the portal at 1280 × 768 CSS pixels at 100% zoom
- **THEN** the sidebar fits without a scrollbar

#### Scenario: Minor sidebar overflow at reduced height

- **WHEN** a manager uses the portal at 1024 × 614 or 1092 × 614 CSS pixels
- **THEN** the sidebar fits without a scrollbar
- **AND** at 819 × 614 CSS pixels the longer menu can still be scrolled to its final controls
