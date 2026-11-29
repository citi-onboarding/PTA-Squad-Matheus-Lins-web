## Purpose

This capability defines the observable F04 visual behavior for everyday navigation and operational presentation in the commercial portal.

## ADDED Requirements

### Requirement: CW-01 Midnight Radiance presentation

The workspace SHALL use the approved semantic visual roles and maintain readable text and controls without using color alone to communicate state (F04, PRD §§8 and 10).

#### Scenario: Approved accent and semantic states

- **WHEN** the workspace and its action and status variants render
- **THEN** the palette, hierarchy and typography follow Midnight Radiance and every meaningful status has a readable label or accessible equivalent

### Requirement: CW-02 Controls and feedback

The workspace SHALL expose clear field labels, validation, action state, selected content and feedback. An in-progress action SHALL retain its accessible name and prevent duplicate activation (F04, PRD §8).

#### Scenario: Action and labelled field

- **WHEN** an action enters loading or a labelled field reports invalid input
- **THEN** the action retains its name and cannot repeat while busy, and the field keeps its label and associated error

#### Scenario: Tabs and feedback

- **WHEN** the user changes the selected view or receives transient feedback
- **THEN** selection is programmatically perceivable and status feedback is announced where appropriate. Critical errors remain available outside transient feedback

### Requirement: CW-03 Distinct workspace states

The workspace SHALL distinguish loading, empty data, error, offline and access denial with readable messaging. A recovery action SHALL appear only when supplied. Access denial SHALL omit protected content (F04, PRD §§8 and 10).

#### Scenario: Pending, empty and failure

- **WHEN** the same view is shown with pending, empty and failed data in turn
- **THEN** each state describes its condition and recovery is offered only for a supplied action

#### Scenario: Offline and access denied

- **WHEN** the workspace is supplied with offline or access-denied state
- **THEN** each state is explicitly labelled and denied content and actions are absent

### Requirement: CW-04 Responsive operational information

The workspace SHALL preserve the supplied values, relationships and available actions across supported widths. Financial values SHALL be presented in BRL (F04, RN-13).

#### Scenario: Narrow and wide information layouts

- **WHEN** the same tabular fixture is displayed at 390 and at a wider viewport
- **THEN** wide tables have identified headers, narrow entries are labelled, numeric information remains readable and all values and permitted actions are retained without horizontal page scrolling

#### Scenario: Credit and timeline evidence

- **WHEN** supplied credit, historical and status data are presented
- **THEN** amounts in cents display in BRL, the actual usage remains readable when the visual indicator is bounded, and history entries retain their supplied labels and timestamps

### Requirement: CW-05 Keyboard and modal accessibility

The portal SHALL provide visible focus, keyboard operability and AA contrast for the presentation of workspace content (PRD §8 and F04).

#### Scenario: Keyboard and modal focus

- **WHEN** the user opens a dialog by keyboard, navigates its content and dismisses it
- **THEN** focus starts meaningfully inside, stays inside while open and returns to the trigger on dismissal. Escape dismisses when the action permits it

#### Scenario: Browser preferences

- **WHEN** the portal is used with increased text or reduced motion
- **THEN** essential feedback and controls remain readable, visible and usable without decorative transitions
