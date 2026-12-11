import { useSession } from "@/features/auth/hooks/use-session";
import { FinanceQueuePage } from "@/features/finance-approval/components/finance-queue-page";

// Renders inside RequireRole("finance-queue"), so the session is loaded. The
// session token keys the queue cache (RN-08).

/** `/financeiro/fila`: the orders awaiting finance (F08, US-008). */
export function FinanceQueueRoute() {
  const { data: user, token } = useSession();
  if (!user || !token) return null;

  return <FinanceQueuePage sessionKey={token} />;
}
