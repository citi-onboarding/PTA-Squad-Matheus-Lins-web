import {
  Activity,
  ArrowLeft,
  BriefcaseBusiness,
  CircleAlert,
  FileSearch,
  LogOut,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import {
  Alert,
  Button,
  Modal,
  StatusBadge,
} from "@/shared/components/workspace-controls";
import { Card } from "@/shared/components/workspace-records";

import { CustomerFinance } from "./customer-finance";
import type { CustomerRecord, CustomerViewer } from "./customer-record";
import { CustomerRecords } from "./customer-records";

const handoffs = {
  Clientes:
    "A listagem de clientes é o destino deste link no fluxo do portal. Esta proposta demonstra a ficha do cliente.",
  "Atualizar do ERP":
    "Esta ficha usa dados ilustrativos. Os valores e o horário exibidos permanecem os da fixture.",
  "Novo pedido":
    "Aqui começa o fluxo de novo pedido para este cliente. A criação do pedido pertence ao fluxo comercial do portal.",
  "Subir documento na triagem":
    "Aqui começa a triagem de um documento deste cliente. O envio e o processamento pertencem ao fluxo de triagem.",
};

const navigation = [
  { label: "Clientes", Icon: BriefcaseBusiness },
  { label: "Clientes em risco", Icon: Activity },
  { label: "Triagem de documentos", Icon: FileSearch },
  { label: "Meus pedidos", Icon: ShoppingBag },
  { label: "Sair", Icon: LogOut },
] as const;

const statusTone = {
  Ativo: "success",
  Bloqueado: "error",
  Inativo: "neutral",
} as const;

export function CustomerLookup({
  customer,
  viewer,
}: {
  customer: CustomerRecord | null;
  viewer: CustomerViewer;
}) {
  const [handoff, setHandoff] = useState<keyof typeof handoffs | null>(null);

  return (
    <div className="bg-canvas min-h-dvh">
      <header className="border-divider bg-canvas-secondary border-b">
        <div className="mx-auto grid max-w-[100rem] grid-cols-[minmax(0,1fr)_minmax(0,auto)] items-center gap-x-3 gap-y-2 px-4 py-3 lg:flex lg:gap-x-5 lg:px-7 lg:py-4">
          <div className="font-heading text-xl font-bold tracking-tight">
            DistriLux<span className="text-primary">.</span>
          </div>
          {customer && (
            <p className="text-text-secondary order-last col-span-2 flex min-w-0 items-center gap-2 text-sm lg:order-none lg:ms-auto">
              <span
                aria-hidden="true"
                className={`size-2 shrink-0 rounded-full ${customer.stale ? "bg-warning" : "bg-success"}`}
              />
              <span>
                {customer.stale ? "ERP indisponível" : "Sincronizado com o ERP"}{" "}
                <span className="text-text tabular-nums">
                  {customer.syncedAt}
                </span>
              </span>
            </p>
          )}
          <div className="border-divider min-w-0 border-s ps-3 text-right text-sm wrap-anywhere lg:text-left">
            <p className="font-semibold">{viewer.name}</p>
            <p className="text-text-secondary">{viewer.role}</p>
          </div>
        </div>
      </header>
      <div className="mx-auto grid max-w-[100rem] grid-cols-1 lg:grid-cols-[12.5rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)]">
        <aside
          aria-label="Áreas do portal"
          className="border-divider bg-canvas-secondary hidden min-h-[calc(100dvh-4.5rem)] border-e px-4 py-7 lg:block"
        >
          <ul className="grid gap-1">
            {navigation.map(({ Icon, label }, index) => (
              <li
                key={label}
                aria-current={index === 0 ? "location" : undefined}
                className={`rounded-control-v2 flex min-w-0 items-center gap-2.5 px-3 py-2.5 text-sm ${index === 0 ? "bg-surface text-text font-semibold" : "text-text-secondary"} ${index === navigation.length - 1 ? "border-divider mt-3 border-t pt-4" : ""}`}
              >
                <Icon
                  aria-hidden="true"
                  className={`size-4 shrink-0 ${index === 0 ? "text-primary" : ""}`}
                />
                <span className="wrap-anywhere">{label}</span>
              </li>
            ))}
          </ul>
        </aside>
        <main className="min-w-0 px-4 pt-5 pb-9 sm:px-7 xl:px-10 xl:pt-8">
          <nav aria-label="Localização" className="mb-2">
            <Link
              to="/clientes"
              onClick={(event) => {
                event.preventDefault();
                setHandoff("Clientes");
              }}
              className="text-text-accent hover:text-primary duration-feedback inline-flex min-h-11 max-w-full items-center gap-2 rounded-sm text-sm font-semibold transition-colors"
            >
              <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
              Clientes
            </Link>
          </nav>
          {customer ? (
            <>
              <div className="border-divider mb-5 flex min-w-0 flex-wrap items-start justify-between gap-4 border-b pb-5 lg:mb-6 lg:pb-6">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <h1 className="font-heading text-2xl leading-tight font-bold tracking-tight wrap-anywhere xl:text-4xl">
                      {customer.name}
                    </h1>
                    <StatusBadge
                      label={customer.status}
                      tone={statusTone[customer.status]}
                    />
                  </div>
                  <p className="text-text-secondary mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm tabular-nums">
                    <span>{customer.code}</span>
                    <span className="wrap-anywhere">CNPJ {customer.taxId}</span>
                  </p>
                </div>
                <div className="grid min-w-0 justify-items-start gap-2 lg:justify-items-end">
                  <Button
                    variant="secondary"
                    onClick={() => setHandoff("Atualizar do ERP")}
                  >
                    <RefreshCw aria-hidden="true" className="size-4 shrink-0" />
                    Atualizar do ERP
                  </Button>
                  <p className="text-text-secondary text-sm tabular-nums">
                    Dados de {customer.syncedAt}
                  </p>
                </div>
              </div>
              {customer.stale && (
                <div className="mb-5">
                  <Alert>
                    ERP indisponível. Dados desatualizados. Última sincronização
                    em {customer.syncedAt}.
                  </Alert>
                </div>
              )}
              <div className="grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(18rem,0.44fr)] xl:gap-6">
                <div className="min-w-0 xl:col-start-2 xl:row-start-1">
                  <CustomerFinance
                    credit={customer.credit}
                    orderRestriction={customer.orderRestriction}
                    onOrder={() => setHandoff("Novo pedido")}
                    onTriage={() => setHandoff("Subir documento na triagem")}
                  />
                </div>
                <div className="grid min-w-0 gap-4 xl:col-start-1 xl:row-start-1">
                  <Card>
                    <dl className="grid grid-cols-2 gap-x-4 gap-y-4 md:grid-cols-4">
                      {[
                        ["Segmento", customer.segment],
                        ["Cidade/UF", customer.location],
                        ["Vendedor", customer.seller],
                        ["Status no ERP", customer.erpStatus],
                      ].map(([label, value]) => (
                        <div key={label} className="min-w-0">
                          <dt className="text-text-secondary mb-1 text-sm wrap-anywhere">
                            {label}
                          </dt>
                          <dd className="font-semibold wrap-anywhere">
                            {value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </Card>
                  {customer.risk && (
                    <section
                      className="rounded-card-compact bg-surface border-divider min-w-0 border p-4 sm:p-5"
                      aria-labelledby="customer-risk"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                        <h2
                          id="customer-risk"
                          className="font-heading flex min-w-0 items-center gap-2.5 text-lg font-semibold"
                        >
                          <CircleAlert
                            aria-hidden="true"
                            className="text-error size-5 shrink-0"
                          />
                          Risco de deixar de comprar
                        </h2>
                        <StatusBadge label={customer.risk.band} tone="error" />
                      </div>
                      <p className="mt-3 max-w-prose font-semibold">
                        {customer.risk.reason}
                      </p>
                      <p className="text-text-secondary mt-2 text-sm">
                        Última compra em {customer.risk.lastPurchase}
                      </p>
                      <p className="text-text-secondary mt-3 text-sm">
                        Calculado em {customer.risk.calculatedAt}. Exemplo
                        ilustrativo. O risco real vem do modelo da equipe.
                      </p>
                    </section>
                  )}
                  <CustomerRecords customer={customer} />
                </div>
              </div>
            </>
          ) : (
            <Alert>Você não tem acesso a esta ficha de cliente.</Alert>
          )}
          {handoff && (
            <Modal title={handoff} onClose={() => setHandoff(null)}>
              <p>{handoffs[handoff]}</p>
            </Modal>
          )}
        </main>
      </div>
    </div>
  );
}
