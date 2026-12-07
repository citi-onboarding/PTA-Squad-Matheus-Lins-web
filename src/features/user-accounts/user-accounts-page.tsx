import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import {
  Alert,
  Button,
  LoadingIndicator,
  Toast,
} from "@/shared/components/workspace-controls";
import { Card, DataTable } from "@/shared/components/workspace-records";
import type { DataColumn } from "@/shared/components/workspace-records";
import { useApiClient } from "@/shared/lib/api/api-client-context";
import { ApiError } from "@/shared/lib/api/errors";

import { AccountForm } from "./account-form";
import { roleLabels } from "./account-role-labels";
import type { AccountWrite } from "./account-form";
import {
  createUserAccount,
  listUserAccounts,
  updateUserAccount,
} from "./user-accounts-api";
import type { UserAccount } from "./user-accounts-api";

const title = "Usuários";
const columns: DataColumn<UserAccount>[] = [
  {
    key: "name",
    header: "Nome",
    cell: ({ name }) => <strong className="wrap-anywhere">{name}</strong>,
  },
  {
    key: "email",
    header: "E-mail",
    cell: ({ email }) => <span className="wrap-anywhere">{email}</span>,
  },
  { key: "role", header: "Papel", cell: ({ role }) => roleLabels[role] },
  {
    key: "sellerCode",
    header: "Código do vendedor no ERP",
    cell: ({ sellerCode }) => (
      <span className="wrap-anywhere">{sellerCode ?? "—"}</span>
    ),
  },
];

export function UserAccountsPage({
  sessionKey,
  currentUserId,
  onSelfEdit,
}: {
  sessionKey: string;
  currentUserId: number;
  onSelfEdit: () => Promise<void>;
}) {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const queryKey = ["user-accounts", sessionKey] as const;
  const accounts = useQuery({
    queryKey,
    queryFn: ({ signal }) => listUserAccounts(client, signal),
    retry: false,
  });
  const [editing, setEditing] = useState<UserAccount | null | undefined>();
  const [notice, setNotice] = useState<string | null>(null);

  async function save(write: AccountWrite) {
    if (write.kind === "create") {
      await createUserAccount(client, write.body);
      setNotice("Usuário cadastrado.");
    } else {
      await updateUserAccount(client, write.id, write.body);
      setNotice("Usuário atualizado.");
    }

    setEditing(undefined);
    if (write.kind === "edit" && write.id === currentUserId) await onSelfEdit();
    await queryClient.invalidateQueries({ queryKey });
  }

  return (
    <section className="mx-auto grid w-full max-w-6xl min-w-0 gap-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          {title}
        </h1>
        <Button
          onClick={() => {
            setNotice(null);
            setEditing(null);
          }}
        >
          Cadastrar usuário
        </Button>
      </header>
      <Toast onDismiss={() => setNotice(null)}>{notice}</Toast>
      <Card>
        {accounts.isPending ? (
          <LoadingIndicator label="Carregando usuários…" />
        ) : accounts.isError ? (
          <div className="grid justify-items-start gap-3">
            <Alert>
              {accounts.error instanceof ApiError &&
              accounts.error.status === 403
                ? "Você não tem acesso a esta página"
                : "Não foi possível carregar os usuários."}
            </Alert>
            <Button
              variant="secondary"
              busy={accounts.isFetching}
              onClick={() => void accounts.refetch()}
            >
              Tentar novamente
            </Button>
          </div>
        ) : accounts.data.length === 0 ? (
          <p className="text-text-secondary">Nenhum usuário cadastrado.</p>
        ) : (
          <DataTable
            caption={title}
            columns={columns}
            rows={accounts.data}
            rowKey={({ id }) => id}
            tableFrom="xl"
            rowAction={(account) => (
              <Button
                ariaLabel={`Editar ${account.name}`}
                variant="secondary"
                onClick={() => {
                  setNotice(null);
                  setEditing(account);
                }}
              >
                Editar
              </Button>
            )}
          />
        )}
      </Card>
      {editing !== undefined && (
        <AccountForm
          account={editing}
          currentUserId={currentUserId}
          onSave={save}
          onClose={() => setEditing(undefined)}
        />
      )}
    </section>
  );
}
