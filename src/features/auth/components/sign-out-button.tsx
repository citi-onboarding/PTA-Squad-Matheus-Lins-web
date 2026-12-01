import { useSignOut } from "../hooks/use-sign-out";

/** Ends the session and returns to the sign-in page, even if the API fails. */
export function SignOutButton() {
  const signOut = useSignOut();

  return (
    <button
      type="button"
      disabled={signOut.isPending}
      onClick={() => signOut.mutate()}
      className="rounded-control border-control-border text-text hover:bg-surface-interactive min-h-11 border px-3 text-sm font-semibold"
    >
      Sair
    </button>
  );
}
