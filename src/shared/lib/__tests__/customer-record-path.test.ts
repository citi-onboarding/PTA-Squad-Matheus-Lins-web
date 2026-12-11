import { describe, expect, it } from "vitest";

import { customerRecordPath } from "../customer-record-path";

describe("customer record path", () => {
  it("opens the record of a customer code", () => {
    expect(customerRecordPath("C0016")).toBe("/clientes/C0016");
  });

  it("escapes a code that is not URL-safe", () => {
    expect(customerRecordPath("C 01/6")).toBe("/clientes/C%2001%2F6");
  });
});
