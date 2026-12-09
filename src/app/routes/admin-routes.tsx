import { useSession } from "@/features/auth/hooks/use-session";
import { ErpSyncHistoryPage } from "@/features/erp-sync-history/erp-sync-history-page";
import { UserAccountsPage } from "@/features/user-accounts/user-accounts-page";
import { getSessionToken } from "@/shared/lib/auth/session-token";

export function UserAccountsRoute() {
  const { data: user, token, refetch } = useSession();
  if (!user || !token) return null;

  return (
    <UserAccountsPage
      key={token}
      sessionKey={token}
      currentUserId={user.id}
      onSelfEdit={async () => {
        if (getSessionToken() === token) await refetch();
      }}
    />
  );
}

export function ErpSyncHistoryRoute() {
  const { token } = useSession();
  return token ? <ErpSyncHistoryPage key={token} sessionKey={token} /> : null;
}
