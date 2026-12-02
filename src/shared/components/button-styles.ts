export type ButtonVariant = "primary" | "secondary" | "tertiary";

/** The button styles, for a router link that must look like a button. */
export function buttonClassName(variant: ButtonVariant = "primary"): string {
  return `rounded-control duration-feedback disabled:bg-neutral-surface disabled:text-text-secondary inline-flex min-h-11 items-center justify-center gap-2 px-4 py-2 font-semibold transition-colors ${variant === "primary" ? "bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-pressed" : variant === "secondary" ? "border-control-border bg-canvas-secondary text-text hover:bg-surface-interactive border" : "text-text-accent hover:bg-surface-interactive bg-transparent"}`;
}
