import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";

import { Select } from "../workspace-controls";

const options = [
  { value: "", label: "Todas" },
  { value: "ON_TIME", label: "Em dia" },
  { value: "EXPIRED", label: "Vencido" },
];

function Controlled({ onChange }: { onChange: (value: string) => void }) {
  const [value, setValue] = useState("");
  return (
    <Select
      label="Situação"
      value={value}
      options={options}
      onChange={(next) => {
        setValue(next);
        onChange(next);
      }}
    />
  );
}

it("F21 shows a native select with a visible label and its options", () => {
  render(
    <Select label="Situação" value="" onChange={vi.fn()} options={options} />,
  );

  const select = screen.getByRole("combobox", { name: "Situação" });
  expect(select.tagName).toBe("SELECT");
  expect(screen.getByText("Situação")).toBeVisible();
  expect(
    screen.getAllByRole("option").map((option) => option.textContent),
  ).toEqual(["Todas", "Em dia", "Vencido"]);
  expect(select).toHaveValue("");
});

it("F21 reports the chosen value when changed with the keyboard", async () => {
  const user = userEvent.setup();
  const onChange = vi.fn();
  render(<Controlled onChange={onChange} />);

  await user.tab();
  const select = screen.getByRole("combobox", { name: "Situação" });
  expect(select).toHaveFocus();
  await user.selectOptions(select, "EXPIRED");

  expect(onChange).toHaveBeenLastCalledWith("EXPIRED");
  expect(select).toHaveValue("EXPIRED");
});
