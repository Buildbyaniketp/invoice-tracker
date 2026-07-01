"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { Card, CardBody } from "@/components/ui/card";

const initial: LoginState = { error: null };

export default function LoginPage() {
  const [state, action, pending] = useActionState(loginAction, initial);

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Brand moment */}
        <div className="animate-rise mb-7 text-center">
          <span className="mx-auto mb-4 flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-sm">
            <span className="font-display text-xl leading-none">C</span>
          </span>
          <h1 className="font-display text-3xl font-medium tracking-tight">
            Chitrarupa
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Invoice tracker for the studio
          </p>
        </div>

        <Card className="animate-rise shadow-lg" style={{ animationDelay: "80ms" }}>
          <CardBody className="p-6">
            <h2 className="text-base font-semibold">Sign in</h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Use your studio account to continue.
            </p>

            <form action={action} className="mt-6 space-y-4">
              <Field label="Email" htmlFor="email">
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                />
              </Field>
              <Field label="Password" htmlFor="password">
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </Field>

              {state.error && (
                <p
                  className="rounded-md border border-danger/25 bg-danger/10 px-3 py-2 text-sm text-danger"
                  role="alert"
                >
                  {state.error}
                </p>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={pending}
              >
                {pending ? "Signing in…" : "Sign in"}
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>
    </main>
  );
}
