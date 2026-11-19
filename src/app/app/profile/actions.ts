"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isOwnedPublicStorageUrl } from "@/lib/supabase/storage";

export type ProfileState = { error?: string; ok?: boolean };

export async function updateProfileNameAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const parsed = z
    .object({ name: z.string().trim().min(1, "Enter a name.").max(80) })
    .safeParse({ name: formData.get("name") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };
  const { data: updated, error } = await supabase
    .from("profiles")
    .update({ name: parsed.data.name })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();
  if (error) return { error: "We couldn't save your name." };
  if (!updated) return { error: "Your profile could not be found." };

  revalidatePath("/app/profile");
  return { ok: true };
}

export async function updateAvatarAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const parsed = z
    .object({ avatarUrl: z.string().url() })
    .safeParse({ avatarUrl: formData.get("avatarUrl") });
  if (!parsed.success) return { error: "That image could not be saved." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };
  if (!isOwnedPublicStorageUrl(parsed.data.avatarUrl, "avatars", user.id)) {
    return { error: "That image could not be saved." };
  }

  const { data: updated, error } = await supabase
    .from("profiles")
    .update({ avatar_url: parsed.data.avatarUrl })
    .eq("id", user.id)
    .select("id")
    .maybeSingle();
  if (error) return { error: "We couldn't save your photo." };
  if (!updated) return { error: "Your profile could not be found." };

  revalidatePath("/app/profile");
  return { ok: true };
}
