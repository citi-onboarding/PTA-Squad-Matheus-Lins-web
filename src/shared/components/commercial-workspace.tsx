import { BriefcaseBusiness, History, RefreshCw } from "lucide-react";
import { useState } from "react";

import {
  Alert,
  Button,
  Input,
  LoadingIndicator,
  Modal,
  Tabs,
  Toast,
} from "./workspace-controls";
import {
  Card,
  CreditLimitCard,
  MobileActionBar,
  ResponsiveTable,
  Timeline,
  type Credit,
  type Entry,
  type Row,
} from "./workspace-records";

type Props = {
  state?: "loading" | "empty" | "error" | "offline" | "denied";
  width?: number;
  busy?: boolean;
  fieldError?: string;
  notice?: string;
  onRetry?: () => void;
  onRefresh?: () => void;
  onOpen?: () => void;
  rows?: Row[];
  credit?: Credit;
  history?: Entry[];
};

export function CommercialWorkspace({
  state,
  width,
  busy,
  fieldError,
  notice,
  onRetry,
  onRefresh,
  onOpen,
  rows,
  credit,
  history,
}: Props) {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const stateText = {
    empty: "Nenhum registro disponível.",
    error: "Não foi possível carregar os dados.",
    offline: "Sem conexão.",
    denied: "Você não tem acesso a esta página.",
  };

  return (
    <div className="bg-canvas min-h-screen">
      <div className="mx-auto grid max-w-[100rem] grid-cols-1 md:grid-cols-[13rem_minmax(0,1fr)]">
        <aside className="border-divider bg-canvas-secondary border-b px-4 py-4 md:min-h-screen md:border-e md:border-b-0 md:px-5 md:py-8">
          <div className="flex flex-wrap items-center justify-between gap-4 md:sticky md:top-8 md:grid md:gap-12">
            <span className="font-heading text-subtitle-v2 font-bold tracking-tight">
              DistriLux<span className="text-primary">.</span>
            </span>
            <nav aria-label="Portal">
              <a
                href="/design-system"
                aria-current="page"
                aria-label="Área comercial"
                className="rounded-control-v2 bg-surface text-text inline-flex min-h-11 max-w-full items-center gap-2.5 px-3 py-2 text-sm font-semibold"
              >
                <BriefcaseBusiness
                  aria-hidden="true"
                  className="text-primary size-4 shrink-0"
                />
                <span className="hidden md:inline">Área comercial</span>
                <span className="md:hidden">Comercial</span>
              </a>
            </nav>
          </div>
        </aside>
        <main className="min-w-0 px-4 py-6 sm:px-8 md:px-10 md:py-10">
          <header className="border-divider mb-6 border-b pb-5 md:mb-8 md:pb-7">
            <h1 className="font-heading text-page-title-mobile md:text-page-title tracking-tight">
              Área comercial
            </h1>
          </header>
          {state ? (
            <Card>
              {state === "loading" ? (
                <LoadingIndicator />
              ) : state === "error" || state === "denied" ? (
                <Alert>{stateText[state]}</Alert>
              ) : (
                <p role="status">{stateText[state]}</p>
              )}
              {state !== "denied" && state !== "loading" && onRetry && (
                <div className="mt-3">
                  <Button onClick={onRetry}>Tente novamente</Button>
                </div>
              )}
            </Card>
          ) : (
            <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              {credit && (
                <div className="lg:col-span-2">
                  <CreditLimitCard credit={credit} />
                </div>
              )}
              <Card>
                <div className="grid grid-cols-1 gap-4">
                  <Input
                    label="Busca"
                    error={fieldError}
                    leadingIcon="search"
                  />
                  <Toast>{notice}</Toast>
                  <Tabs
                    sections={[
                      {
                        label: "Visão geral",
                        content: rows ? (
                          <ResponsiveTable
                            rows={rows}
                            width={width}
                            onOpen={onOpen}
                          />
                        ) : null,
                      },
                      {
                        label: "Histórico",
                        content: (
                          <p className="text-text-secondary">
                            Consulte os eventos registrados abaixo.
                          </p>
                        ),
                      },
                    ]}
                  />
                </div>
              </Card>
              {history && (
                <Card>
                  <h2 className="font-heading text-section-title-v2 mb-4 flex items-center gap-2.5">
                    <History
                      aria-hidden="true"
                      className="text-text-accent size-5 shrink-0"
                    />
                    Eventos
                  </h2>
                  <Timeline entries={history} />
                </Card>
              )}
              <div className="lg:col-span-2">
                <MobileActionBar>
                  <Button
                    variant="secondary"
                    onClick={() => setDetailsOpen(true)}
                  >
                    Detalhes
                  </Button>
                  <Button busy={busy} onClick={onRefresh}>
                    <RefreshCw aria-hidden="true" className="size-4 shrink-0" />
                    Atualizar
                  </Button>
                </MobileActionBar>
              </div>
              {detailsOpen && (
                <Modal title="Detalhes" onClose={() => setDetailsOpen(false)}>
                  <p>Informações da área comercial.</p>
                </Modal>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
