import { useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { BrandLockup } from "@/shared/components/brand-lockup";
import { Alert, Button, Input } from "@/shared/components/workspace-controls";
import { ApiError } from "@/shared/lib/api/errors";
import { useMotionPreference } from "@/shared/lib/motion-preference";

import { useSignIn } from "../hooks/use-sign-in";
import type { DemoAccount } from "../lib/demo-accounts";
import { homePathFor } from "../lib/role-access";
import { returnPathFrom } from "../lib/return-path";
import type { SignInLocationState } from "../lib/return-path";
import { DemoAccountList } from "./demo-account-list";
import { SignInHero } from "./sign-in-hero";

/**
 * The charged sign-in (US-001, MR2-08): the static glass card with the form,
 * first in reading order, and the hero column beside it from 900 px.
 */
export function SignInPage({
  demoAccounts = [],
  demoPassword = "",
}: {
  /** Presentation accounts listed below the card (MR2-10). */
  demoAccounts?: readonly DemoAccount[];
  /** With it, choosing an account signs in at once (local development only). */
  demoPassword?: string;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const signIn = useSignIn();
  const { motion } = useMotionPreference();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [shaking, setShaking] = useState(false);
  const [entered, setEntered] = useState(false);
  const headingId = useId();
  const passwordRef = useRef<HTMLInputElement>(null);

  function chooseAccount(account: DemoAccount) {
    setEmail(account.email);
    setPassword(demoPassword);
    if (demoPassword) submit(account.email, demoPassword);
    else passwordRef.current?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit(email, password);
  }

  function submit(email: string, password: string) {
    signIn.mutate(
      { email, password },
      {
        onSuccess: ({ user }) => {
          const target =
            returnPathFrom(location.state as SignInLocationState) ??
            homePathFor(user.role);
          // The new page drives the truck in once (MR2-08).
          void navigate(target, {
            replace: true,
            state: motion ? { truck: true } : undefined,
          });
        },
        onError: () => setShaking(true),
      },
    );
  }

  return (
    <main className="text-text flex min-h-dvh items-center px-3 py-8 sm:px-8">
      <div className="mx-auto grid w-full max-w-[1180px] grid-cols-[minmax(0,420px)] items-center justify-center gap-[clamp(32px,6vw,96px)] min-[900px]:grid-cols-[minmax(0,1.1fr)_minmax(0,420px)]">
        <div className="mx-auto w-full max-w-[420px]">
          <section
            aria-labelledby={headingId}
            data-glass=""
            onAnimationEnd={(event) => {
              if (event.animationName === "pop") setEntered(true);
              else setShaking(false);
            }}
            className={`rounded-dialog-v2 border-hairline shadow-floating backdrop-blur-chrome conic-border before:animate-conic-spin bg-canvas-secondary/40 relative w-full border bg-(image:--gradient-glass) p-[clamp(22px,5vw,36px)] ${cardAnimation(motion, shaking, entered)}`}
          >
            <BrandLockup className="flex justify-center" />
            <h1
              id={headingId}
              className="font-display mt-5 text-center text-[1.75rem] leading-tight font-extrabold tracking-[-0.04em]"
            >
              Entrar no portal
            </h1>
            <p className="text-text-secondary mt-1.5 text-center text-sm">
              Use o e-mail e a senha da DistriLux.
            </p>
            <form className="mt-6 grid gap-4" onSubmit={handleSubmit}>
              <Input
                label="E-mail"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={setEmail}
              />
              <Input
                label="Senha"
                type="password"
                autoComplete="current-password"
                inputRef={passwordRef}
                required
                value={password}
                onChange={setPassword}
              />
              {signIn.isError ? (
                <Alert>
                  {signIn.error instanceof ApiError &&
                  signIn.error.status === 401
                    ? "E-mail ou senha incorretos"
                    : "Não foi possível entrar agora. Tente novamente."}
                </Alert>
              ) : null}
              <Button type="submit" busy={signIn.isPending}>
                Entrar
              </Button>
            </form>
          </section>
          {demoAccounts.length > 0 && (
            <DemoAccountList accounts={demoAccounts} onChoose={chooseAccount} />
          )}
        </div>
        <SignInHero motion={motion} />
      </div>
    </main>
  );
}

/** The card pops in once, then shakes on a failed attempt (MR2-08). */
function cardAnimation(motion: boolean, shaking: boolean, entered: boolean) {
  if (!motion) return "";
  if (shaking) return "animate-shake";
  return entered ? "" : "animate-pop";
}
