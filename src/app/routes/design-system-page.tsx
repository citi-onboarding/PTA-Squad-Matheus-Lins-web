import { CommercialWorkspace } from "@/shared/components/commercial-workspace";

export function DesignSystemPage() {
  return (
    <CommercialWorkspace
      rows={[{ name: "Registro de demonstração", cents: 3500000 }]}
      credit={{ limitCents: 5000000, usedCents: 3500000, percent: 70 }}
      history={[{ label: "Ativo", timestamp: "28/11/2026" }]}
    />
  );
}
