import { http, HttpResponse } from "msw";
import type { HttpHandler } from "msw";

const API = "http://localhost:3001";

const synced = {
  lastSuccessAt: "2026-11-30T17:00:00.000Z",
  lastAttemptAt: "2026-11-30T17:00:00.000Z",
  lastResult: "SUCCESS",
};

/**
 * Defaults for API calls every internal page makes (portal structure, F04),
 * so route tests that do not care about them still run under
 * `onUnhandledRequest: "error"`. Tests override them with `server.use`.
 */
export const handlers: HttpHandler[] = [
  http.get(`${API}/sync/status`, () =>
    HttpResponse.json({
      customers: synced,
      products: synced,
      receivables: synced,
    }),
  ),
  http.get(`${API}/customers`, () => HttpResponse.json({ items: [] })),
  // The administrator's user list (F01 / US-001).
  http.get(`${API}/users`, () => HttpResponse.json({ items: [] })),
  // The seller's high-risk block on /clientes (F28): no calculation.
  http.get(`${API}/churn-risks`, () => HttpResponse.json({ items: [] })),
  // The customer record lists the customer's portal orders (F09).
  http.get(`${API}/orders`, () => HttpResponse.json({ items: [] })),
  // The manager's contracts page (F21).
  http.get(`${API}/contracts`, () => HttpResponse.json({ items: [] })),
  http.get(`${API}/contract-notices`, () => HttpResponse.json({ items: [] })),
  // Documentos recebidos of finance and the manager (F24): an empty inbox.
  http.get(`${API}/documents/inbox`, () => HttpResponse.json({ items: [] })),
  // The dashboard, home of the manager and finance (F13, F14): a quiet week.
  http.get(`${API}/dashboard/weekly-revenue`, () =>
    HttpResponse.json({
      weekStart: "2026-11-30",
      weekEnd: "2026-12-06",
      totalCents: 0,
      previousTotalCents: 0,
      variationCents: 0,
      variationPercent: null,
      bySeller: [],
      byState: [],
      lastSyncAt: synced.lastSuccessAt,
    }),
  ),
  http.get(`${API}/dashboard/overdue-customers`, () => HttpResponse.json([])),
  // The revenue evolution (F15): no month listed, so none is chosen.
  http.get(`${API}/dashboard/monthly-revenue`, () =>
    HttpResponse.json({ months: [], lastSyncAt: synced.lastSuccessAt }),
  ),
];
