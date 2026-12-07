/** The v2 glass surface (DESIGN.md "glass-card"): gradient fill and blur. */
export const glass = "bg-(image:--gradient-glass) backdrop-blur-glass";

/**
 * The v2 record surfaces of `DataTable` (DESIGN.md "Table"), for a screen
 * that renders its own table or cards: it keeps colour and radius here.
 */
export const recordStyles = {
  frame:
    "rounded-table border-hairline bg-canvas-secondary/55 overflow-x-auto border",
  headerCell:
    "text-text-secondary bg-surface/85 px-3 py-2.5 text-sm font-medium",
  row: "border-hairline hover:bg-primary/7 relative border-t transition-colors",
  card: `rounded-card-compact border-hairline relative grid min-w-0 gap-3 border p-3.5 ${glass}`,
};
