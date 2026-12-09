## Context

See `proposal.md`. The backend change `f12-history-load-report` serves
`GET /history-load/report` (`files` with counts and `byProblem`) and
`GET /history-load/issues` (`items`, `page`, `pageSize`, `total`). The portal
has the Midnight Radiance 2 components (`Card`, `DataTable` with cards below
768 px, `Select`, `Modal`, `StatusBadge`, `Alert`), `RequireRole` with
`ProtectedPage`, and features built as `api` → `queries` → `components`
(contracts is the closest example).

## Goals / Non-Goals

**Goals:** a read-only page in a new feature `history-load`, with the filters in
the address so a reload keeps them.

**Non-Goals:** the administration home (`/admin`, #28).

## Decisions

### D1. A feature `history-load` and a route in `src/app`

`src/features/history-load/` holds the Zod types of both answers, the API
functions with the injected `ApiClient`, the query options (keys with the
session and every filter), and the components. `src/app/routes/` maps the
address (`?arquivo=&tratamento=&motivo=&pagina=`) to the filter, like
contracts.

### D2. A new protected page `history-load`

`ProtectedPage` gains `history-load`, allowed only to `ADMIN`, and the menu
gains "Carga do histórico" (`/admin/carga`). It is a separate entry from
`admin` so #28 can keep `/admin` for its own page.

### D3. The list shows everything by default

The list starts without filters, so the API's order puts pending issues first;
a click on a problem of a file block sets the three filters. The reason filter
offers the reasons present in the report.

### D4. Labels in the portal

The API sends `reasonLabel`; the portal only translates the treatment
(Pendente, Descartada, Corrigida) and the file codes (the report's
`fileName`).

## Risks / Trade-offs

- [#28 also edits the menu] → one more item in the same list; a merge conflict
  is possible and is reported, not resolved here.
- [The backend pull request must merge first] → the page shows the request
  error and "Tentar de novo" until the routes exist.
