import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { z } from "zod";

import {
  Alert,
  Button,
  Input,
  Modal,
  Select,
} from "@/shared/components/workspace-controls";
import { ApiError } from "@/shared/lib/api/errors";
import { roleSchema } from "@/shared/lib/auth/role";
import type { Role } from "@/shared/lib/auth/role";

import { roleLabels } from "./account-role-labels";
import type {
  CreateAccount,
  UpdateAccount,
  UserAccount,
} from "./user-accounts-api";

// Finance is offered like the other roles (PM, 2026-12-08).
const assignable = (["ADMIN", "MANAGER", "FINANCE", "SELLER"] as const).map(
  (value) => ({ value, label: roleLabels[value] }),
);
const emailSchema = z.email();

/** Trimmed and lowercased, as at sign-in. */
const loginEmail = (email: string) => email.trim().toLowerCase();

type FormFields = {
  name: string;
  email: string;
  role: Role;
  sellerCode: string;
  password: string;
};

type FieldErrors = Partial<Record<Exclude<keyof FormFields, "role">, string>>;

export type AccountWrite =
  | { kind: "create"; body: CreateAccount }
  | { kind: "edit"; id: number; body: UpdateAccount };

function validate(fields: FormFields, creating: boolean): FieldErrors {
  const errors: FieldErrors = {};
  if (!fields.name.trim() || fields.name.includes("\u0000"))
    errors.name = "Informe um nome válido.";
  if (!emailSchema.safeParse(loginEmail(fields.email)).success)
    errors.email = "Informe um e-mail válido.";
  if (fields.role === "SELLER" && !fields.sellerCode.trim())
    errors.sellerCode = "Informe o código do vendedor no ERP.";
  if ((creating || fields.password) && fields.password.length < 8)
    errors.password = "Informe uma senha com pelo menos oito caracteres.";
  return errors;
}

function writeError(error: unknown) {
  if (error instanceof ApiError) {
    switch (error.status) {
      case 400:
        return "Revise os campos. Ao trocar a senha, informe uma diferente da atual.";
      case 403:
        return "Você não tem permissão para realizar esta operação.";
      case 404:
        return "Usuário não encontrado.";
      case 409:
        return "E-mail já cadastrado. Informe outro endereço.";
      case 422:
        return "Código do vendedor não encontrado nos clientes do ERP.";
    }
  }
  return "Não foi possível salvar o usuário. Tente novamente.";
}

export function AccountForm({
  account,
  currentUserId,
  onSave,
  onClose,
}: {
  account: UserAccount | null;
  currentUserId: number;
  onSave: (write: AccountWrite) => Promise<void>;
  onClose: () => void;
}) {
  const [fields, setFields] = useState<FormFields>({
    name: account?.name ?? "",
    email: account?.email ?? "",
    role: account?.role ?? "SELLER",
    sellerCode: account?.sellerCode ?? "",
    password: "",
  });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const writing = useRef(false);
  const ownAccount = account?.id === currentUserId;

  function change<Field extends keyof FormFields>(
    key: Field,
    value: FormFields[Field],
  ) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  function buildWrite(): AccountWrite | null {
    const { name, email, role, sellerCode, password } = fields;
    if (!account) {
      return {
        kind: "create",
        body: {
          name,
          email: loginEmail(email),
          role,
          password,
          ...(role === "SELLER" && { sellerCode }),
        },
      };
    }

    const body: UpdateAccount = {};
    if (name !== account.name) body.name = name;
    // A new email moves the account to another person (task #28).
    if (loginEmail(email) !== loginEmail(account.email))
      body.email = loginEmail(email);
    if (!ownAccount && role !== account.role) body.role = role;
    if (role === "SELLER" && sellerCode !== account.sellerCode)
      body.sellerCode = sellerCode;
    if (password) body.password = password;
    return Object.keys(body).length > 0
      ? { kind: "edit", id: account.id, body }
      : null;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (writing.current) return;

    setFailure(null);
    const validation = validate(fields, !account);
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;
    const write = buildWrite();
    if (!write) return;

    writing.current = true;
    setBusy(true);
    change("password", "");
    try {
      await onSave(write);
    } catch (error) {
      setFailure(writeError(error));
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }

  return (
    <Modal
      title={account ? "Editar usuário" : "Cadastrar usuário"}
      description="O papel define as funções disponíveis no portal."
      onClose={() => {
        if (!writing.current) onClose();
      }}
    >
      <form
        noValidate
        onSubmit={(event) => void submit(event)}
        className="mt-4 grid gap-4"
      >
        <Input
          label="Nome"
          value={fields.name}
          onChange={(value) => change("name", value)}
          error={errors.name}
          required
          disabled={busy}
        />
        <Input
          label="E-mail"
          type="email"
          value={fields.email}
          onChange={(value) => change("email", value)}
          error={errors.email}
          hint={
            account
              ? "Trocar o e-mail encerra as sessões abertas desta conta."
              : undefined
          }
          required
          disabled={busy}
        />
        {ownAccount ? (
          <p>
            <span className="text-text-secondary">Papel</span>{" "}
            <span>{roleLabels[fields.role]}</span>
          </p>
        ) : (
          <Select
            label="Papel"
            value={fields.role}
            options={assignable}
            onChange={(value) => change("role", roleSchema.parse(value))}
          />
        )}
        {fields.role === "SELLER" && (
          <Input
            label="Código do vendedor no ERP"
            value={fields.sellerCode}
            onChange={(value) => change("sellerCode", value)}
            error={errors.sellerCode}
            required
            disabled={busy}
          />
        )}
        <Input
          label={account ? "Nova senha (opcional)" : "Senha inicial"}
          type="password"
          autoComplete="new-password"
          value={fields.password}
          onChange={(value) => change("password", value)}
          error={errors.password}
          hint="Use pelo menos oito caracteres."
          required={!account}
          disabled={busy}
        />
        {failure && <Alert>{failure}</Alert>}
        <div className="flex justify-end">
          <Button type="submit" busy={busy}>
            {busy ? "Salvando…" : account ? "Salvar alterações" : "Cadastrar"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
