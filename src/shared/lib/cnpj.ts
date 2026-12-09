/** `46042350000111` → `46.042.350/0001-11`; other values are shown as is. */
export function formatCnpj(cnpj: string): string {
  const match = /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/.exec(cnpj);
  return match
    ? `${match[1]}.${match[2]}.${match[3]}/${match[4]}-${match[5]}`
    : cnpj;
}
