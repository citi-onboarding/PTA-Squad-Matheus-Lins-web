/** The v2 glass surface (DESIGN.md "glass-card"): gradient fill and blur. */
export const glass = "bg-(image:--gradient-glass) backdrop-blur-glass";

/**
 * The v2 record surfaces of `DataTable` (DESIGN.md "Table"), for a screen
 * that renders its own table or cards: it keeps colour and radius here.
 */
export const recordStyles = {
  frame:
    "rounded-table border-hairline bg-canvas-secondary/55 overflow-x-auto border",
  /** The lavender 40 % rule closes the header. */
  headerCell:
    "text-text-secondary bg-surface/85 border-text-accent/40 border-b px-3 py-2.5 text-sm font-medium",
  /**
   * The hover tint and the 3 px yellow bar. The bar is an inset shadow on the
   * first cell, because a table row does not paint its own shadow.
   */
  row: "border-hairline hover:bg-primary/7 relative border-t transition-colors hover:[&>td:first-child]:shadow-[inset_3px_0_0_var(--color-primary)]",
  card: `rounded-card-compact border-hairline relative grid min-w-0 gap-3 border p-3.5 ${glass}`,
};
