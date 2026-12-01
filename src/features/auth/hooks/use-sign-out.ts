import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { useApiClient } from "@/shared/lib/api/api-client-context";
import { clearSessionToken } from "@/shared/lib/auth/session-token";

import { logout } from "../api/logout";

/** Ends the session and shows the sign-in page, even if the API call fails. */
export function useSignOut() {
  const client = useApiClient();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => logout(client),
    onSettled: async () => {
      // Leave the internal page before discarding the token: otherwise the
      // protected layout redirects first and keeps this page as the return
      // page of the next sign-in, which may be another user's. `flushSync`
      // renders the sign-in page now instead of in a later transition.
      await navigate("/entrar", { replace: true, flushSync: true });
      clearSessionToken();
      // Discard every cached API response, not only the session: customer
      // data belongs to this session's user and role (RN-08).
      queryClient.clear();
    },
  });
}
