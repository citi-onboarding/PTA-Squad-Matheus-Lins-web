import { buttonClassName } from "@/shared/components/button-styles";

import { useSignOut } from "../hooks/use-sign-out";

/** Ends the session and returns to the sign-in page, even if the API fails. */
export function SignOutButton() {
  const signOut = useSignOut();

  return (
    <button
      type="button"
      disabled={signOut.isPending}
      onClick={() => signOut.mutate()}
      className={`${buttonClassName("secondary")} text-sm`}
    >
      Sair
    </button>
  );
}
