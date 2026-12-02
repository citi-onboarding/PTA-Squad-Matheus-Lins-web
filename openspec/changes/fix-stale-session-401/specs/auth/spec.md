## Purpose

Makes an unauthorized API answer end only the session it belongs to, so a late answer to a request of a previous session cannot sign out the current user (F01, US-001, RN-08). It refines the requirement "Any unauthorized API answer ends the session" of the `f01-login` change.

## ADDED Requirements

### Requirement: Only a 401 for the current session ends it

When an API call answers 401, the portal MUST discard the session and show `/entrar` only if that call was sent with the current session token. A 401 for a call sent with another token or without a token MUST leave the current session and page untouched. In every case the call itself MUST still fail with status 401 for its caller.

#### Scenario: 401 for the current session

- **WHEN** a signed-in user opens an internal page and a call sent with the current session token answers 401
- **THEN** the session is discarded and `/entrar` is shown

#### Scenario: Late 401 from a previous session

- **WHEN** a call sent with the previous session's token answers 401 after the user signed in again with a new token
- **THEN** the new session is kept, the user stays on the internal page, and that call fails with status 401

#### Scenario: 401 for a call sent without a token

- **WHEN** a session exists and a call that was sent without a token answers 401
- **THEN** the session is kept and that call fails with status 401
