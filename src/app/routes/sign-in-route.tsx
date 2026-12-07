import { SignInPage } from "@/features/auth/components/sign-in-page";

import { LazyAtmosphere } from "../portal/atmosphere/lazy-atmosphere";

/**
 * The sign-in route (US-001, MR2-08): the charged sign-in page over the
 * login-strength atmosphere. The atmosphere lives in the application layer, so
 * the auth feature does not import it.
 */
export function SignInRoute() {
  return (
    <div className="relative isolate">
      <LazyAtmosphere scene="login" />
      <SignInPage />
    </div>
  );
}
