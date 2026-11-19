"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string };

const signInSchema = z.object({
  email: z.string().email("Enter a valid email address.").max(254),
  password: z.string().min(1, "Enter your password.").max(128),
  next: z.string().optional(),
});

const signUpSchema = z.object({
  name: z.string().trim().min(1, "Tell us your name.").max(80),
  email: z.string().email("Enter a valid email address.").max(254),
  password: z.string().min(8, "Use at least 8 characters.").max(128),
});

export async function signInAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const supabase = await createClient();
  let error;
  try {
    ({ error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password,
    }));
  } catch {
    return { error: "The account service is unavailable right now. Please try again later." };
  }

  if (error) {
    return { error: "We couldn't sign you in. Check your email and password." };
  }

  const next = parsed.data.next;
  redirect(next === "/app" || next?.startsWith("/app/") ? next : "/app");
}

export async function signUpAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = signUpSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0].message };
  }

  const origin = (await headers()).get("origin") ?? "";
  const supabase = await createClient();
  let result;
  try {
    result = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        data: { name: parsed.data.name },
        emailRedirectTo: `${origin}/auth/confirm?next=/app`,
      },
    });
  } catch {
    return { error: "The account service is unavailable right now. Please try again later." };
  }

  const { data, error } = result;

  if (error) {
    return { error: "We couldn't create your account. Please try again in a moment." };
  }

  // If email confirmation is disabled, a session exists immediately.
  if (data.session) {
    redirect("/app");
  }

  return {
    message:
      "Almost there. Check your email for a confirmation link to finish creating your account.",
  };
}

export async function signOutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
