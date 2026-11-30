"use client";

import { useActionState } from "react";
import { Warning } from "@phosphor-icons/react";
import { signInAction, type AuthState } from "@/app/auth/actions";
import { Field } from "@/components/auth/AuthShell";

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, pending] = useActionState<AuthState, FormData>(
    signInAction,
    {},
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {next && <input type="hidden" name="next" value={next} />}

      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        placeholder="you@email.com"
        maxLength={254}
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        placeholder="Your password"
        maxLength={128}
      />

      {state.error && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-control bg-danger-soft px-3 py-2.5 text-sm text-danger"
        >
          <Warning size={16} weight="fill" />
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="press mt-1 rounded-control border-[2.5px] border-line bg-accent px-5 py-3.5 text-sm font-extrabold uppercase tracking-[0.06em] text-accent-fg shadow-soft-sm disabled:opacity-60"
      >
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
