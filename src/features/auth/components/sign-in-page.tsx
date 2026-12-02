import { useState } from "react";
import type { FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import { Alert, Button, Input } from "@/shared/components/workspace-controls";
import { Card } from "@/shared/components/workspace-records";
import { ApiError } from "@/shared/lib/api/errors";

import { useSignIn } from "../hooks/use-sign-in";
import { homePathFor } from "../lib/role-access";
import { returnPathFrom } from "../lib/return-path";
import type { SignInLocationState } from "../lib/return-path";

export function SignInPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const signIn = useSignIn();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    signIn.mutate(
      { email, password },
      {
        onSuccess: ({ user }) => {
          const target =
            returnPathFrom(location.state as SignInLocationState) ??
            homePathFor(user.role);
          void navigate(target, { replace: true });
        },
      },
    );
  }

  return (
    <main className="bg-canvas text-text flex min-h-dvh items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <Card>
          <p className="font-heading text-xl font-bold tracking-tight">
            DistriLux<span className="text-primary">.</span>
          </p>
          <h1 className="font-heading mt-4 text-2xl font-bold tracking-tight">
            Entrar no portal
          </h1>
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
              required
              value={password}
              onChange={setPassword}
            />
            {signIn.isError ? (
              <Alert>
                {signIn.error instanceof ApiError && signIn.error.status === 401
                  ? "E-mail ou senha incorretos"
                  : "Não foi possível entrar agora. Tente novamente."}
              </Alert>
            ) : null}
            <Button type="submit" busy={signIn.isPending}>
              Entrar
            </Button>
          </form>
        </Card>
      </div>
    </main>
  );
}
