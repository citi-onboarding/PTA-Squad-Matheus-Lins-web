import { formatCnpj } from "@/shared/lib/cnpj";

import type { AgentStep } from "../types/document";

/** A step as the person reads it: a Portuguese title and its details (design D11). */
export type StepView = { title: string; details: string[] };

/** The Portuguese title and details of a recorded agent step (design D11). */
export function stepView(step: AgentStep): StepView {
  switch (step.kind) {
    case "READ":
      return {
        title: "Leitura do documento",
        details: [step.inputSummary.replace(/ \(\d+ bytes\)$/, "")],
      };
    case "TOOL_REFUSED":
      return { title: "Consulta recusada", details: [] };
    case "NOTE":
      return {
        title: "Texto encontrado no documento",
        details: [step.outputSummary],
      };
    case "CONCLUSION":
      return { title: "Conclusão", details: [step.outputSummary] };
    case "TOOL_CALL": {
      const lookup = lookups.get(step.tool ?? "");
      if (lookup)
        return {
          title: lookup.title,
          details: lookupDetails(step, lookup.formatSearched),
        };
      return {
        title: toolTitles.get(step.tool ?? "") ?? "Consulta do agente",
        details: [],
      };
    }
  }
}

/** The portal's own lookups, whose summaries are JSON (backend F18 #17, F19 #18). */
const lookups = new Map<
  string,
  { title: string; formatSearched?: (searched: string) => string }
>([
  [
    "customer_lookup_cnpj",
    { title: "Busca do cliente pelo CNPJ", formatSearched: formatCnpj },
  ],
  ["customer_lookup_name", { title: "Busca do cliente pelo nome" }],
  ["product_lookup_code", { title: "Busca do produto pelo código" }],
  ["product_lookup_description", { title: "Busca do produto pela descrição" }],
]);

/** The agent's tools: only a title, their JSON is written for the model. */
const toolTitles = new Map<string, string>([
  ["query_customers", "Consulta de clientes"],
  ["query_products", "Consulta de produtos"],
  ["query_receivables", "Consulta de títulos"],
  ["query_contracts", "Consulta de contratos"],
  ["propose_order_draft", "Proposta de pedido"],
  ["propose_contract", "Proposta de contrato"],
  ["suggest_forward", "Sugestão de encaminhamento"],
]);

function lookupDetails(
  step: AgentStep,
  formatSearched: (searched: string) => string = (searched) => searched,
): string[] {
  const input = parseJson(step.inputSummary);
  const searched =
    typeof input === "string" ? [input] : isTextList(input) ? input : null;
  const found = parseJson(step.outputSummary);
  if (!searched || !isTextList(found)) return [];
  return [
    `Buscado: ${searched.map(formatSearched).join(", ")}`,
    found.length > 0 ? `Encontrado: ${found.join(", ")}` : "Nada encontrado",
  ];
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isTextList(value: unknown): value is string[] {
  return (
    Array.isArray(value) && value.every((entry) => typeof entry === "string")
  );
}
