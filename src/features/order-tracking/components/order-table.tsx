import { DataTable } from "@/shared/components/workspace-records";
import type { DataColumn } from "@/shared/components/workspace-records";
import { reais } from "@/shared/lib/brl";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeDate } from "@/shared/lib/format-recife";

import type { OrderSummary } from "../types/order-tracking";
import { ErpNumber, OrderDetailLink, OrderStatusBadge } from "./order-cells";

/** Columns shared by Meus pedidos and the customer record block. */
const orderColumns = {
  number: {
    key: "number",
    header: "Pedido",
    cell: (order) => <span>#{order.id}</span>,
  },
  customer: {
    key: "customer",
    header: "Cliente",
    cell: (order) => (
      <span className="grid">
        <span>{order.customerName}</span>
        <span className="text-text-secondary text-sm tabular-nums">
          {order.customerCode}
        </span>
      </span>
    ),
  },
  date: {
    key: "date",
    header: "Data",
    cell: (order) => (
      <span className="tabular-nums">
        {formatRecifeDate(parseAbsolute(order.createdAt))}
      </span>
    ),
  },
  total: {
    key: "total",
    header: "Total",
    numeric: true,
    cell: (order) => reais(order.totalCents),
  },
  status: {
    key: "status",
    header: "Status",
    cell: (order) => <OrderStatusBadge status={order.status} />,
  },
  erp: {
    key: "erp",
    header: "Nº ERP",
    cell: (order) => <ErpNumber value={order.erpOrderNumber} />,
  },
  createdBy: {
    key: "created-by",
    header: "Criado por",
    cell: (order) => order.createdBy.name,
  },
  // Task #36: the same creator, named for the team view.
  seller: {
    key: "seller",
    header: "Vendedor",
    cell: (order) => order.createdBy.name,
  },
} satisfies Record<string, DataColumn<OrderSummary>>;

export type OrderColumn = keyof typeof orderColumns;

/** Orders in the responsive data table, each opening its detail (US-009). */
export function OrderTable({
  caption,
  columns,
  orders,
  tableFrom,
}: {
  caption: string;
  columns: readonly OrderColumn[];
  orders: OrderSummary[];
  /** Wide column sets switch to the table only from 1024 px. */
  tableFrom?: "md" | "lg" | "xl" | "2xl";
}) {
  return (
    <DataTable
      caption={caption}
      columns={columns.map((column) => orderColumns[column])}
      rows={orders}
      rowKey={(order) => order.id}
      rowAction={(order) => <OrderDetailLink id={order.id} />}
      {...(tableFrom && { tableFrom })}
    />
  );
}
