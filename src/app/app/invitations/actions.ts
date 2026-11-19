"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { invitationResultMessage, type InvitationResult } from "@/lib/invitations";

export type InviteState = { error?: string; ok?: boolean };

export async function acceptInvitationAction(
  _prev: InviteState,
  formData: FormData,
): Promise<InviteState> {
  const parsed = z
    .object({ inviteId: z.string().uuid() })
    .safeParse({ inviteId: formData.get("inviteId") });
  if (!parsed.success) return { error: "Invalid invitation." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };

  const { data: invite } = await supabase
    .from("invitations")
    .select("id, trip_id")
    .eq("id", parsed.data.inviteId)
    .eq("invitee_id", user.id)
    .maybeSingle();
  if (!invite) return { error: "This invitation is no longer available." };

  const { data: result, error } = await supabase.rpc("accept_trip_invitation", {
    p_invitation_id: invite.id,
  });
  if (error) return { error: "We couldn't accept this invitation. Your trip membership was not changed. Please try again." };
  const message = invitationResultMessage(result as InvitationResult);
  if (message) return { error: message };

  // Revalidate all paths that display trip membership or details.
  revalidatePath("/app/invitations");
  revalidatePath("/app");
  revalidatePath(`/app/trips/${invite.trip_id}`);
  revalidatePath(`/app/trips/${invite.trip_id}/members`);
  revalidatePath(`/app/trips/${invite.trip_id}/contributions`);
  revalidatePath(`/app/trips/${invite.trip_id}/expenses`);
  return { ok: true };
}

export async function declineInvitationAction(
  _prev: InviteState,
  formData: FormData,
): Promise<InviteState> {
  const parsed = z
    .object({ inviteId: z.string().uuid() })
    .safeParse({ inviteId: formData.get("inviteId") });
  if (!parsed.success) return { error: "Invalid invitation." };

  const supabase = await createClient();
  const { data: result, error } = await supabase.rpc("decline_trip_invitation", {
    p_invitation_id: parsed.data.inviteId,
  });
  if (error) return { error: "We couldn't decline this invitation. Please try again." };
  const message = invitationResultMessage(result as InvitationResult);
  if (message) return { error: message };

  revalidatePath("/app/invitations");
  return { ok: true };
}
