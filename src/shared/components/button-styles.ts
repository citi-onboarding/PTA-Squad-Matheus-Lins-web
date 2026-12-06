export type ButtonVariant = "primary" | "secondary" | "tertiary";

/** Every action is a pill (DESIGN.md v2, button contracts). */
const base =
  "rounded-button duration-hover ease-standard disabled:bg-neutral-surface disabled:text-text-secondary inline-flex min-h-11 items-center justify-center gap-2 px-4 py-2 font-semibold transition-[color,background-color,border-color,box-shadow,translate,scale] disabled:translate-y-0 disabled:scale-100 disabled:shadow-none";

const variants: Record<ButtonVariant, string> = {
  // Lifts 2 px and glows on hover, presses to 96 %.
  primary:
    "bg-primary text-on-primary hover:bg-primary-hover hover:shadow-glow-primary-hover active:bg-primary-pressed hover:-translate-y-0.5 active:scale-96",
  // The full-opacity control border keeps the boundary at 3:1 (DESIGN.md).
  secondary:
    "border-control-border text-text hover:bg-primary-tint hover:border-primary hover:text-primary border bg-white/4",
  tertiary:
    "text-text-accent hover:text-primary bg-transparent underline-offset-3 hover:underline",
};

/** The button styles, for a router link that must look like a button. */
export function buttonClassName(variant: ButtonVariant = "primary"): string {
  return `${base} ${variants[variant]}`;
}
