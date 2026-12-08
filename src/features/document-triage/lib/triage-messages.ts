/* eslint-disable @typescript-eslint/no-unused-vars -- Red stub; Green replaces it. */
/** The actions whose errors the triage explains (design D6). */
export type TriageAction =
  "upload" | "choose-customer" | "confirm-order" | "save-contract";

/** The Portuguese message for an action's error; never the API's text. */
export function triageErrorMessage(
  _action: TriageAction,
  _error: unknown,
): string {
  throw new Error("Not implemented");
}
