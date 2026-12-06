import { SignInPage } from "@/features/auth/components/sign-in-page";
import { parseDemoAccounts } from "@/features/auth/lib/demo-accounts";
import { env } from "@/shared/lib/env/env";

import { LazyAtmosphere } from "../portal/atmosphere/lazy-atmosphere";

/** Read once: the presentation accounts come from local configuration. */
const DEMO_ACCOUNTS = parseDemoAccounts(env.VITE_DEMO_ACCOUNTS);

/**
 * The presentation password, only in the local development server: a
 * production build replaces `import.meta.env.DEV` with `false` and drops it.
 */
const DEMO_PASSWORD = import.meta.env.DEV
  ? (import.meta.env.VITE_DEMO_PASSWORD ?? "")
  : "";

/**
 * The sign-in route (US-001, MR2-08): the charged sign-in page over the
 * login-strength atmosphere. The atmosphere lives in the application layer, so
 * the auth feature does not import it.
 */
export function SignInRoute() {
  return (
    <div className="relative isolate">
      <LazyAtmosphere scene="login" />
      <SignInPage demoAccounts={DEMO_ACCOUNTS} demoPassword={DEMO_PASSWORD} />
    </div>
  );
}
