import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import {
  Alert,
  Button,
  LoadingIndicator,
  Modal,
  Select,
  StatusBadge,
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
import type { AccountStatus, UserAccount } from "./user-accounts-api";

const title = "Usuários";
const statusOptions: { value: AccountStatus; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "active", label: "Ativos" },
  { value: "inactive", label: "Desativados" },
];
const columns: DataColumn<UserAccount>[] = [
  {
    key: "name",
    header: "Nome",
    cell: ({ name, active }) => (
      <span className="inline-flex flex-wrap items-center gap-2">
        <strong className="wrap-anywhere">{name}</strong>
        {!active && <StatusBadge label="Desativada" />}
      </span>
    ),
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
  const [status, setStatus] = useState<AccountStatus>("all");
  const accounts = useQuery({
    queryKey: ["user-accounts", sessionKey, status],
    queryFn: ({ signal }) => listUserAccounts(client, status, signal),
    retry: false,
  });
  const [editing, setEditing] = useState<UserAccount | null | undefined>();
  const [notice, setNotice] = useState<string | null>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [toggling, setToggling] = useState<number | null>(null);
  const [confirmingDeactivation, setConfirmingDeactivation] =
    useState<UserAccount | null>(null);
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: ["user-accounts", sessionKey] });

  /** Deactivation ends the person's sessions at once, so it is confirmed first. */
  function requestToggle(account: UserAccount) {
    setNotice(null);
    setRefusal(null);
    if (!account.active) {
      void toggleActive(account);
      return;
    }
    if (account.id === currentUserId) {
      setRefusal("Você não pode desativar a própria conta.");
      return;
    }
    setConfirmingDeactivation(account);
  }

  async function toggleActive(account: UserAccount) {
    setConfirmingDeactivation(null);
    setToggling(account.id);
    try {
      await updateUserAccount(client, account.id, { active: !account.active });
      setNotice(account.active ? "Conta desativada." : "Conta reativada.");
      await refresh();
    } catch {
      setRefusal(
        "Não foi possível alterar a situação da conta. Tente novamente.",
      );
    } finally {
      setToggling(null);
    }
  }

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
    await refresh();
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
            setRefusal(null);
            setEditing(null);
          }}
        >
          Cadastrar usuário
        </Button>
      </header>
      <Toast onDismiss={() => setNotice(null)}>{notice}</Toast>
      {refusal && <Alert>{refusal}</Alert>}
      <div className="w-full min-w-0 sm:w-56">
        <Select
          label="Situação"
          value={status}
          options={statusOptions}
          onChange={(value) => {
            const option = statusOptions.find((item) => item.value === value);
            if (option) setStatus(option.value);
          }}
        />
      </div>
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
              <span className="inline-flex flex-wrap justify-end gap-2 xl:flex-nowrap">
                <Button
                  ariaLabel={`Editar ${account.name}`}
                  variant="secondary"
                  onClick={() => {
                    setNotice(null);
                    setRefusal(null);
                    setEditing(account);
                  }}
                >
                  Editar
                </Button>
                <Button
                  ariaLabel={`${account.active ? "Desativar" : "Reativar"} ${account.name}`}
                  variant="secondary"
                  busy={toggling === account.id}
                  onClick={() => requestToggle(account)}
                >
                  {account.active ? "Desativar" : "Reativar"}
                </Button>
              </span>
            )}
          />
        )}
      </Card>
      {confirmingDeactivation && (
        <Modal
          title={`Desativar a conta de ${confirmingDeactivation.name}?`}
          description={`${confirmingDeactivation.name} sai do portal e do app na hora e só volta a entrar depois que a conta for reativada. Pedidos, contatos e documentos continuam ligados à conta.`}
          onClose={() => setConfirmingDeactivation(null)}
        >
          <div className="mt-4 flex justify-end">
            <Button onClick={() => void toggleActive(confirmingDeactivation)}>
              Desativar conta
            </Button>
          </div>
        </Modal>
      )}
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
