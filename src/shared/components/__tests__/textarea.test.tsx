import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { Textarea } from "../workspace-controls";

function Controlled({
  error,
  initial = "",
}: {
  error?: string;
  initial?: string;
}) {
  const [value, setValue] = useState(initial);
  return (
    <Textarea
      label="Nota (opcional)"
      hint="Até 500 caracteres."
      value={value}
      onChange={setValue}
      limit={500}
      error={error}
    />
  );
}

describe("F27 Textarea (DESIGN.md text fields)", () => {
  it("is a labelled multi-line field described by its hint and counter", () => {
    render(<Controlled initial="Ligou" />);

    const field = screen.getByRole("textbox", { name: "Nota (opcional)" });
    expect(field.tagName).toBe("TEXTAREA");
    expect(field).toHaveAccessibleDescription(/Até 500 caracteres\./);
    expect(field).toHaveAccessibleDescription(/5\/500/);
    expect(field).not.toHaveAttribute("aria-invalid");
  });

  it("updates the counter as the user types and keeps text past the limit", async () => {
    const user = userEvent.setup();
    render(<Controlled initial={"a".repeat(499)} />);

    const field = screen.getByRole("textbox", { name: "Nota (opcional)" });
    await user.type(field, "bc");

    expect(field).toHaveValue(`${"a".repeat(499)}bc`);
    expect(screen.getByText("501/500")).toBeInTheDocument();
  });

  it("marks the field invalid and ties the error to it", () => {
    render(<Controlled error="A nota pode ter até 500 caracteres." />);

    const field = screen.getByRole("textbox", { name: "Nota (opcional)" });
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription(
      /A nota pode ter até 500 caracteres\./,
    );
  });
});
