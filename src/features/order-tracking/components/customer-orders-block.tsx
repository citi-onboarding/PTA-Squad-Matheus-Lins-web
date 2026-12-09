import { useQuery } from "@tanstack/react-query";
import { useId } from "react";

import {
  Alert,
  LoadingIndicator,
} from "@/shared/components/workspace-controls";
import { Card } from "@/shared/components/workspace-records";
import { useApiClient } from "@/shared/lib/api/api-client-context";

import { orderListQueryOptions } from "../queries/order-tracking-queries";
import { LoadError } from "./order-cells";
import { OrderTable } from "./order-table";

const TITLE = "Pedidos deste cliente no portal";

/** The customer's portal orders in the customer record (US-009). */
export function CustomerOrdersBlock({
  sessionKey,
  customerCode,
}: {
  /** The current session; lists are cached per session (RN-08). */
  sessionKey: string;
  customerCode: string;
}) {
  const client = useApiClient();
  const titleId = useId();
  const list = useQuery(
    orderListQueryOptions(client, sessionKey, { customerCode }),
  );

  return (
    // The design-system Card inside a section named by its heading, as the
    // order detail summary does.
    <section aria-labelledby={titleId} className="min-w-0">
      <Card>
        <div className="grid min-w-0 gap-3">
          <h2 id={titleId} className="font-heading text-lg font-semibold">
            {TITLE}
          </h2>
          {list.isPending ? (
            <LoadingIndicator />
          ) : list.isError ? (
            <LoadError
              message="Não foi possível carregar os pedidos."
              onRetry={() => void list.refetch()}
            />
          ) : list.data.length === 0 ? (
            <Alert tone="neutral">Nenhum pedido deste cliente no portal</Alert>
          ) : (
            <OrderTable
              caption={TITLE}
              columns={["number", "date", "status", "total", "createdBy"]}
              orders={list.data}
              // Beside the sidebar and the credit column, the five columns and
              // the action need more than a 1280 px screen gives them.
              tableFrom="2xl"
            />
          )}
        </div>
      </Card>
    </section>
  );
}
