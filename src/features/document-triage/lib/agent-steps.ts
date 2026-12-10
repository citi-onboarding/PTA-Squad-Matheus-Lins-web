import type { AgentStep } from "../types/document";

/** A step as the person reads it: a Portuguese title and its details (design D11). */
export type StepView = { title: string; details: string[] };

/** The Portuguese title and details of a recorded agent step (design D11). */
export function stepView(step: AgentStep): StepView {
  void step;
  throw new Error("Not implemented");
}
