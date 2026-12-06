import { describe, expect, it } from "vitest";

// MR2-10: presentation accounts read from local configuration.

type DemoAccount = { name: string; email: string; label: string };
type DemoAccountsModule = {
  parseDemoAccounts: (raw: string | undefined) => DemoAccount[];
};

// Loaded through a glob so a missing module fails on an assertion (Red).
const modules = import.meta.glob<DemoAccountsModule>("../lib/demo-accounts.ts");

async function load(): Promise<DemoAccountsModule> {
  const entry = modules["../lib/demo-accounts.ts"];
  expect(entry, "the demo accounts module must exist").toBeDefined();
  return entry!();
}

describe("MR2-10 presentation accounts", () => {
  it("reads name, e-mail and role, labels the role in Portuguese and keeps the order", async () => {
    const { parseDemoAccounts } = await load();
    expect(
      parseDemoAccounts(
        "Ana|ana@example.test|SELLER; Bia|bia@example.test|MANAGER;Caio|caio@example.test|FINANCE;Duda|duda@example.test|ADMIN",
      ),
    ).toEqual([
      { name: "Ana", email: "ana@example.test", label: "Ana (vendedor)" },
      { name: "Bia", email: "bia@example.test", label: "Bia (gerente)" },
      { name: "Caio", email: "caio@example.test", label: "Caio (financeiro)" },
      {
        name: "Duda",
        email: "duda@example.test",
        label: "Duda (administrador)",
      },
    ]);
  });

  it("skips malformed entries", async () => {
    const { parseDemoAccounts } = await load();
    expect(
      parseDemoAccounts(
        "Ana|ana@example.test|SELLER;;semcampos;Bia|not-an-email|MANAGER;Caio|caio@example.test|OWNER;|x@example.test|ADMIN",
      ),
    ).toEqual([
      { name: "Ana", email: "ana@example.test", label: "Ana (vendedor)" },
    ]);
  });

  it.each([undefined, "", "   "])(
    "returns no account without configuration (%j)",
    async (raw) => {
      const { parseDemoAccounts } = await load();
      expect(parseDemoAccounts(raw)).toEqual([]);
    },
  );
});
