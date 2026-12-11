import { createBrowserRouter } from "react-router-dom";
import type { RouteObject } from "react-router-dom";

import { ProtectedLayout } from "@/features/auth/components/protected-layout";
import { RequireRole } from "@/features/auth/components/require-role";
import { RoleHomeRedirect } from "@/features/auth/components/role-home-redirect";
import type { ProtectedPage } from "@/features/auth/lib/role-access";

import { PortalLayout } from "./portal/portal-layout";
import { ErpSyncHistoryRoute, UserAccountsRoute } from "./routes/admin-routes";
import { ContractNoticesRoute, ContractsRoute } from "./routes/contract-routes";
import { DashboardRoute } from "./routes/dashboard-routes";
import { CustomerLookupPage } from "./routes/customer-lookup-page";
import {
  CustomerRecordRoute,
  CustomerSearchRoute,
} from "./routes/customer-routes";
import { ChurnRisksRoute } from "./routes/churn-risk-routes";
import { FinanceQueueRoute } from "./routes/finance-routes";
import { ReceivedDocumentsRoute } from "./routes/received-documents-routes";
import { DesignSystemPage } from "./routes/design-system-page";
import { NewOrderRoute, OrderRoute } from "./routes/order-routes";
import {
  MyOrdersRoute,
  OrderDetailRoute,
} from "./routes/order-tracking-routes";
import { NotFoundPage } from "./routes/not-found-page";
import { RouteErrorPage } from "./routes/route-error-page";
import { HistoryLoadRoute } from "./routes/history-load-routes";
import { SignInRoute } from "./routes/sign-in-route";
import { DocumentRoute, TriageRoute } from "./routes/triage-routes";
import { UnderConstructionPage } from "./routes/under-construction-page";

/** A provisional internal page, shown only to the roles allowed on it. */
function rolePage(
  path: string,
  page: ProtectedPage,
  title: string,
): RouteObject {
  return {
    path,
    element: (
      <RequireRole page={page}>
        <UnderConstructionPage title={title} />
      </RequireRole>
    ),
  };
}

export const routes: RouteObject[] = [
  {
    path: "/entrar",
    element: <SignInRoute />,
    errorElement: <RouteErrorPage />,
  },
  // F04 visual proposal: fixture-only previews outside the session shell.
  {
    path: "/design-system",
    element: <DesignSystemPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    path: "/design-system/ficha",
    element: <CustomerLookupPage />,
    errorElement: <RouteErrorPage />,
  },
  {
    // Every internal page requires a session (F01, US-001).
    element: (
      <ProtectedLayout>
        {(user) => <PortalLayout user={user} />}
      </ProtectedLayout>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <RoleHomeRedirect /> },
      {
        path: "clientes",
        element: (
          <RequireRole page="customers">
            <CustomerSearchRoute />
          </RequireRole>
        ),
      },
      {
        path: "clientes/:code",
        element: (
          <RequireRole page="customers">
            <CustomerRecordRoute />
          </RequireRole>
        ),
      },
      {
        path: "pedidos",
        element: (
          <RequireRole page="orders">
            <MyOrdersRoute />
          </RequireRole>
        ),
      },
      {
        path: "pedidos/:id/detalhes",
        element: (
          <RequireRole page="orders">
            <OrderDetailRoute />
          </RequireRole>
        ),
      },
      {
        path: "pedidos/novo",
        element: (
          <RequireRole page="new-order">
            <NewOrderRoute />
          </RequireRole>
        ),
      },
      {
        path: "pedidos/:id",
        element: (
          <RequireRole page="new-order">
            <OrderRoute />
          </RequireRole>
        ),
      },
      {
        path: "triagem",
        element: (
          <RequireRole page="triage">
            <TriageRoute />
          </RequireRole>
        ),
      },
      {
        path: "triagem/:id",
        element: (
          <RequireRole page="triage">
            <DocumentRoute />
          </RequireRole>
        ),
      },
      {
        path: "financeiro/fila",
        element: (
          <RequireRole page="finance-queue">
            <FinanceQueueRoute />
          </RequireRole>
        ),
      },
      {
        path: "clientes-em-risco",
        element: (
          <RequireRole page="churn-risks">
            <ChurnRisksRoute />
          </RequireRole>
        ),
      },
      {
        path: "painel",
        element: (
          <RequireRole page="dashboard">
            <DashboardRoute />
          </RequireRole>
        ),
      },
      {
        path: "contratos",
        element: (
          <RequireRole page="contracts">
            <ContractsRoute />
          </RequireRole>
        ),
      },
      {
        path: "contratos/avisos",
        element: (
          <RequireRole page="contracts">
            <ContractNoticesRoute />
          </RequireRole>
        ),
      },
      {
        path: "documentos/recebidos",
        element: (
          <RequireRole page="received-documents">
            <ReceivedDocumentsRoute />
          </RequireRole>
        ),
      },
      rolePage("admin", "admin", "Administração"),
      {
        path: "admin/usuarios",
        element: (
          <RequireRole page="admin">
            <UserAccountsRoute />
          </RequireRole>
        ),
      },
      {
        path: "admin/sincronizacao",
        element: (
          <RequireRole page="admin">
            <ErpSyncHistoryRoute />
          </RequireRole>
        ),
      },
      {
        path: "admin/carga",
        element: (
          <RequireRole page="history-load">
            <HistoryLoadRoute />
          </RequireRole>
        ),
      },
    ],
  },
  {
    path: "*",
    element: <NotFoundPage />,
  },
];

export const router = createBrowserRouter(routes);
