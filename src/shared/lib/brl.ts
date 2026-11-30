const format = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export const reais = (cents: number) => format.format(cents / 100);
