import { Plus } from "lucide-react";
import { useRef } from "react";

import { Alert, Button, Input } from "@/shared/components/workspace-controls";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { reais } from "@/shared/lib/brl";

import { useProductSearch } from "../hooks/use-product-search";

/** Active product search; Enter adds the first result (US-005, RN-04). */
export function ProductSearch({
  sessionKey,
  onAdd,
}: {
  sessionKey: string;
  onAdd: (productCode: string) => void;
}) {
  const client = useApiClient();
  const field = useRef<HTMLInputElement>(null);
  const search = useProductSearch(client, sessionKey);
  const products = search.products;

  function add(productCode: string) {
    onAdd(productCode);
    search.clear();
    field.current?.focus();
  }

  return (
    <section aria-label="Busca de produtos" className="grid gap-3">
      <Input
        label="Adicionar produto"
        type="search"
        leadingIcon="search"
        hint="Digite o código ou a descrição. Enter adiciona o primeiro."
        // The API refuses a term above 100 characters.
        maxLength={100}
        value={search.text}
        onChange={search.changeText}
        inputRef={field}
        onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          search.addFirst(add);
        }}
      />
      {search.searching && (
        <p role="status" className="text-text-secondary">
          Buscando produtos…
        </p>
      )}
      {search.failed && (
        <Alert>Não foi possível buscar produtos. Tente de novo.</Alert>
      )}
      {products && products.length === 0 && (
        <p className="text-text-secondary">Nenhum produto ativo encontrado.</p>
      )}
      {products && products.length > 0 && (
        <ul
          aria-label="Produtos encontrados"
          className="rounded-card-compact border-divider divide-divider divide-y border"
        >
          {products.map((product) => (
            <li
              key={product.code}
              className="grid min-w-0 gap-2 p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center"
            >
              <div className="grid min-w-0 gap-1">
                <p className="flex flex-wrap gap-x-2 text-sm tabular-nums">
                  <span className="font-semibold">{product.code}</span>
                  <span className="text-text-secondary">{product.unit}</span>
                  <span className="text-text-secondary">
                    {reais(product.listPriceCents)}
                  </span>
                </p>
                <p className="wrap-anywhere">{product.description}</p>
              </div>
              <Button
                variant="secondary"
                ariaLabel={`Adicionar ${product.code}`}
                onClick={() => add(product.code)}
              >
                <Plus aria-hidden="true" className="size-4 shrink-0" />
                Adicionar
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
