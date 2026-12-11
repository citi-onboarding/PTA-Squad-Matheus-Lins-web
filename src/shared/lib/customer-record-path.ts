/** The customer record route, `/clientes/:code`, with the code escaped (F04). */
export function customerRecordPath(customerCode: string): string {
  return `/clientes/${encodeURIComponent(customerCode)}`;
}
