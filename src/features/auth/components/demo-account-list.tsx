import type { DemoAccount } from "../lib/demo-accounts";

/**
 * The presentation accounts below the sign-in card (MR2-10). Choosing one
 * fills the e-mail, and in the local development server signs in at once.
 */
export function DemoAccountList({
  accounts,
  onChoose,
}: {
  accounts: readonly DemoAccount[];
  onChoose: (account: DemoAccount) => void;
}) {
  return (
    <ul
      aria-label="Contas de apresentação"
      className="text-text-secondary mt-5 flex flex-wrap justify-center gap-x-1.5 gap-y-1 text-center text-xs leading-relaxed"
    >
      {accounts.map((account, index) => (
        <li key={account.email} className="inline-flex items-center gap-1.5">
          {index > 0 && <span aria-hidden="true">·</span>}
          <button
            type="button"
            onClick={() => onChoose(account)}
            className="text-text-accent hover:text-text inline-flex min-h-6 cursor-pointer items-center rounded-sm px-0.5 font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {account.label}
          </button>
        </li>
      ))}
    </ul>
  );
}
