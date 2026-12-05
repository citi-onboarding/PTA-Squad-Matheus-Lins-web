import { ApiError } from "@/shared/lib/api/errors";
import { parseAbsolute } from "@/shared/lib/datetime";
import { formatRecifeTime } from "@/shared/lib/format-recife";

import type { OrderDetail, OrderItem, OrderStatus } from "../types/order";

/** An order has at most 50 items (RN-06). */
export const MAX_ITEMS = 50;

/** Only DRAFT and CREDIT_BLOCKED orders can be changed (backend PR #13). */
export function isEditable(status: OrderStatus): boolean {
  return status === "DRAFT" || status === "CREDIT_BLOCKED";
}

/** The save line: draft or credit-blocked, with the last save time. */
export function saveLine(order: OrderDetail): string {
  const time = formatRecifeTime(parseAbsolute(order.updatedAt));
  return order.status === "CREDIT_BLOCKED"
    ? `Pedido #${order.id} bloqueado por limite · salvo às ${time}`
    : `Rascunho #${order.id} salvo automaticamente às ${time}`;
}

/** A whole number from 1 to 9999, or null for anything else. */
export function parseQuantity(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const quantity = Number(text.trim());
  return quantity >= 1 && quantity <= 9999 ? quantity : null;
}

/** Share of the available limit the order uses; full when there is none. */
export function usagePercent(order: OrderDetail): number {
  if (order.availableLimitCents <= 0) return 100;
  return Math.round((order.totalCents / order.availableLimitCents) * 100);
}

const changeErrors: Record<number, string> = {
  400: "A quantidade de uma linha vai até 9999.",
  409: "Este pedido não está mais em rascunho e não pode ser alterado.",
  // The API uses 422 for a 51st item, an inactive product, and an inactive
  // customer, without a code that tells them apart (design D3).
  422: "O pedido não aceitou a alteração. Confira se o cliente e o produto continuam ativos e se o pedido tem menos de 50 itens.",
};

/** Why a change was not saved; none for 401, which ends the session (backend ADR 0005). */
export function changeErrorMessage(error: Error): string | undefined {
  if (error instanceof ApiError) {
    if (error.status === 401) return undefined;
    if (changeErrors[error.status]) return changeErrors[error.status];
  }
  return "Não foi possível salvar a alteração. Confira a conexão e tente de novo.";
}

const openCustomerErrors: Record<number, string> = {
  403: "Você não tem acesso a este cliente",
  404: "Cliente não encontrado",
  422: "Este cliente não está ativo: novos pedidos não são permitidos.",
};

const openOrderErrors: Record<number, string> = {
  403: "Você não tem acesso a este pedido",
  404: "Pedido não encontrado",
};

/** A final reason the order of a customer cannot open, if any. */
export function openCustomerError(error: Error): string | undefined {
  return error instanceof ApiError
    ? openCustomerErrors[error.status]
    : undefined;
}

/** A final reason an order cannot open, if any. */
export function openOrderError(error: Error): string | undefined {
  return error instanceof ApiError ? openOrderErrors[error.status] : undefined;
}

/** Adds still waiting in the queue, per product code. */
export type QueuedAdds = Readonly<Record<string, number>>;

/** Whether adding the product sums on a line, saved or still being added. */
export function isRepeatedAdd(
  items: readonly OrderItem[],
  queuedAdds: QueuedAdds,
  productCode: string,
): boolean {
  return (
    items.some((item) => item.productCode === productCode) ||
    (queuedAdds[productCode] ?? 0) > 0
  );
}

/**
 * RN-06: a new product that would be the 51st item, counting new products still
 * waiting in the queue, is refused before any request.
 */
export function refusesAdd(
  items: readonly OrderItem[],
  queuedAdds: QueuedAdds,
  productCode: string,
): boolean {
  if (isRepeatedAdd(items, queuedAdds, productCode)) return false;
  const queuedNew = Object.entries(queuedAdds).filter(
    ([code, count]) =>
      count > 0 && !items.some((item) => item.productCode === code),
  ).length;
  return items.length + queuedNew >= MAX_ITEMS;
}

/** The notice after the API confirms a repeated product was summed. */
export function sumNotice(productCode: string): string {
  return `${productCode} já estava no pedido: quantidade somada`;
}

const customerStatusLabels = {
  ACTIVE: "Ativo",
  BLOCKED: "Bloqueado",
  INACTIVE: "Inativo",
} as const;

/** The customer status as the seller reads it, such as "Bloqueado". */
export function customerStatusLabel(
  status: keyof typeof customerStatusLabels,
): string {
  return customerStatusLabels[status];
}

/** The customer record, where the seller returns from an order. */
export function customerRecordPath(customerCode: string): string {
  return `/clientes/${encodeURIComponent(customerCode)}`;
}
