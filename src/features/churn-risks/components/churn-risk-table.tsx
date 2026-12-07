import { Button, StatusBadge } from "@/shared/components/workspace-controls";
import { DataTable } from "@/shared/components/workspace-records";
import type { DataColumn } from "@/shared/components/workspace-records";
import { reais } from "@/shared/lib/brl";

import {
  bandView,
  lastContactText,
  lastPurchaseText,
  sellerLabel,
} from "../lib/churn-risk-view";
import type { ChurnRiskItem } from "../types/churn-risk";

const CAPTION = "Clientes em risco";

const columns: DataColumn<ChurnRiskItem>[] = [
  {
    key: "customer",
    header: "Cliente",
    cell: (item) => (
      <span className="grid min-w-0">
        <span className="wrap-anywhere">{item.customerName}</span>
        <span className="text-text-secondary text-sm tabular-nums">
          {item.customerCode}
        </span>
      </span>
    ),
  },
  {
    key: "seller",
    header: "Vendedor",
    cell: (item) => sellerLabel(item.seller),
  },
  {
    key: "band",
    header: "Risco",
    cell: (item) => <StatusBadge {...bandView(item.band)} />,
  },
  {
    key: "reason",
    header: "Motivo",
    cell: (item) => <span className="wrap-anywhere">{item.mainReason}</span>,
  },
  {
    key: "last-purchase",
    header: "Última compra",
    cell: (item) => (
      <span className="tabular-nums">
        {lastPurchaseText(item.lastPurchaseAt)}
      </span>
    ),
  },
  {
    key: "revenue",
    header: "Faturamento 12 meses",
    numeric: true,
    cell: (item) => reais(item.revenueLast12MonthsCents),
  },
  {
    key: "last-contact",
    header: "Último contato",
    cell: (item) => (
      <span className="grid min-w-0">
        <span>{lastContactText(item.lastContact)}</span>
        {item.lastContact?.note && (
          <span className="text-text-secondary text-sm wrap-anywhere">
            {item.lastContact.note}
          </span>
        )}
      </span>
    ),
  },
];

/**
 * The customers at risk in the responsive data table (US-027), with
 * "Marcar contato" on each row only when `onRecordContact` is given.
 */
export function ChurnRiskTable({
  items,
  onRecordContact,
}: {
  items: ChurnRiskItem[];
  onRecordContact?: (item: ChurnRiskItem) => void;
}) {
  return (
    <DataTable
      caption={CAPTION}
      columns={columns}
      rows={items}
      rowKey={(item) => item.customerCode}
      // Seven columns and the action do not fit beside the menu at 1024 px.
      tableFrom="xl"
      {...(onRecordContact && {
        rowAction: (item: ChurnRiskItem) => (
          <Button
            variant="secondary"
            ariaLabel={`Marcar contato com ${item.customerName}`}
            onClick={() => onRecordContact(item)}
          >
            Marcar contato
          </Button>
        ),
      })}
    />
  );
}
