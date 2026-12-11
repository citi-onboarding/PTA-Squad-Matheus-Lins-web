---
title: ADR-0005
status: proposed
date: 2026-12-09
owners: [FlavioNorberto]
tags: [api-transport, files, security, authentication, F18]
supersedes: null
superseded_by: null
---

# 0005: Files go through the shared API transport

## Context

Until the triage screen (change `f18-document-triage`, F18), every call from the
portal to the backend sent and received JSON. The shared transport
(`src/shared/lib/api/create-client.ts`) always serialized the body as JSON and
read the answer as text, and every feature reached the API only through the
injected `ApiClient`. That client is also where the repository's browser
security boundaries live: request paths must be relative so credentials never
go to another origin, the Bearer header comes from `getAuthHeaders`, a 401 ends
the session through one flow, and non-2xx answers become `ApiError`.

The triage needs two things JSON cannot carry: uploading a PDF as
`multipart/form-data` (`POST /documents`) and showing a stored PDF
(`GET /documents/:id/file`). A document belongs to its uploader or the manager
(RN-08), so the file must be fetched with the person's session. A plain
`<iframe src>` or `<object data>` pointing at the API cannot send the Bearer
header, and a `fetch` written inside a feature would skip the guards above.
More uploads and downloads are expected (history files, exports), so the way
the first one is done sets the pattern.

## Decision

Files go through the shared transport, never around it:

- `ApiClient.request` sends a `FormData` body untouched: no JSON serialization
  and no `Content-Type`, so the browser sets the multipart boundary.
- `ApiClient.requestBlob(path, options)` reads a binary answer as a `Blob`.
- Both share one internal `send()` with JSON requests, so the relative-path
  guard, the auth headers, the timeout (overridable per call, for example 60 s
  for an upload), the 401 flow, and `ApiError` apply to every answer type.
- A feature shows a protected file from memory (an object URL created from the
  `Blob` and revoked when the view closes), never from an API URL in markup.

Rules future changes must keep: no feature calls `fetch` for the API, no API
URL is placed in `src`, `href`, or `data` of the markup to reach a protected
resource, and any new body or answer type is added to the shared transport with
the same guards and tests.

## Consequences

### Positive

- Uploads and downloads get the same authentication, origin guard, timeout, and
  expired-session handling as JSON calls, with no second code path to secure.
- The change is additive: JSON requests behave as before and the existing
  transport tests still pass.
- Features stay testable with MSW through the injected `ApiClient`, as AGENTS.md
  requires.
- The next upload or download reuses `FormData` and `requestBlob` instead of
  inventing its own call.

### Negative

- A file is held in browser memory while it is shown (up to 10 MB per open
  document in the triage) and must be released by the feature that created the
  object URL.
- Browsers without an inline PDF viewer need a fallback link to the object URL
  ("Abrir PDF em nova aba"); the transport cannot stream a file to a native
  viewer.
- jsdom loses the name and bytes of a `File` inside `FormData`, so unit tests
  check the field and type, and only the end-to-end test sends a real file.

## Alternatives considered

### `fetch` inside the feature

Simple for one screen, but it bypasses the auth headers, the 401 flow, and the
relative-path guard, which are browser security boundaries of the repository,
and each new file feature would copy it.

### `<iframe src>` or `<object data>` pointing at the API

The browser cannot attach the Bearer header to that request, so the file route
would have to be public or use a cookie or token in the URL, which leaks the
credential to history and logs.

### The PDF as base64 inside JSON

Fits the existing transport, but it needs a different backend contract and
makes the file about 33 % larger.

### A PDF rendering library (`pdf.js`)

Renders the same way everywhere, but it is a new dependency that needs approval
and still needs the bytes fetched with the session; the native viewer plus a
link fallback is enough for the triage.

## References

- Change summary: `docs/changes/f18-document-triage.md`.
- OpenSpec change: `openspec/changes/f18-document-triage/` (design D1 and D2).
- Code: `src/shared/lib/api/create-client.ts` and its tests in
  `src/shared/lib/api/create-client.test.ts`.
- Backend: `GET /documents/:id/file`, `PTA-Squad-Matheus-Lins-Backend` PR #30.
- AGENTS.md, "Browser and security boundaries".
