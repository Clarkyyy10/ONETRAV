"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { pesosToCentavos } from "@/lib/data/mutations";
import { invitationResultMessage, type InvitationResult } from "@/lib/invitations";
import { isOwnedPublicStorageUrl } from "@/lib/supabase/storage";
import { optionalDateSchema, pesoAmountSchema } from "@/lib/validation";

export type ManageState = { error?: string; ok?: boolean };

export type SearchState = {
  error?: string;
  results?: { id: string; name: string; publicId: string; avatarUrl: string | null }[];
};

/* ------------------------- Trip settings ------------------------- */
const tripSchema = z.object({
  tripId: z.string().uuid(),
  name: z.string().trim().min(1, "Give your trip a name.").max(120),
  destination: z.string().trim().max(120).optional(),
  description: z.string().trim().max(500).optional(),
  startDate: optionalDateSchema,
  endDate: optionalDateSchema,
  fundingDeadline: optionalDateSchema,
  status: z.enum(["planning", "funding", "ready", "ongoing", "completed", "cancelled"]),
  target: pesoAmountSchema.optional(),
  contributionMode: z.enum(["equal", "custom"]),
});

export async function updateTripAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const parsed = tripSchema.safeParse({
    tripId: formData.get("tripId"),
    name: formData.get("name"),
    destination: formData.get("destination") ?? undefined,
    description: formData.get("description") ?? undefined,
    startDate: formData.get("startDate") ?? undefined,
    endDate: formData.get("endDate") ?? undefined,
    fundingDeadline: formData.get("fundingDeadline") ?? undefined,
    status: formData.get("status"),
    target: formData.get("target") ?? undefined,
    contributionMode: formData.get("contributionMode"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (parsed.data.startDate && parsed.data.endDate && parsed.data.endDate < parsed.data.startDate) {
    return { error: "The end date can't be before the start date." };
  }
  if (
    parsed.data.startDate &&
    parsed.data.fundingDeadline &&
    parsed.data.fundingDeadline > parsed.data.startDate
  ) {
    return { error: "The funding deadline can't be after the trip starts." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };
  const { data: result, error } = await supabase.rpc("update_trip_settings", {
    p_trip_id: parsed.data.tripId,
    p_name: parsed.data.name,
    p_destination: parsed.data.destination || "",
    p_description: parsed.data.description || "",
    p_start_date: parsed.data.startDate || null,
    p_end_date: parsed.data.endDate || null,
    p_funding_deadline: parsed.data.fundingDeadline || null,
    p_status: parsed.data.status,
    p_target_centavos: pesosToCentavos(parsed.data.target ?? 0),
    p_contribution_mode: parsed.data.contributionMode,
  });
  if (error || result !== "updated") {
    return { error: "You don't have permission to edit this trip." };
  }
  revalidatePath(`/app/trips/${parsed.data.tripId}`);
  revalidatePath(`/app/trips/${parsed.data.tripId}/settings`);
  return { ok: true };
}

export async function updateTripCoverAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const parsed = z
    .object({ tripId: z.string().uuid(), coverUrl: z.string().url() })
    .safeParse({ tripId: formData.get("tripId"), coverUrl: formData.get("coverUrl") });
  if (!parsed.success) return { error: "That image could not be saved." };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };
  if (!isOwnedPublicStorageUrl(parsed.data.coverUrl, "trip-covers", parsed.data.tripId)) {
    return { error: "That image could not be saved." };
  }

  const { data: updated, error } = await supabase
    .from("trips")
    .update({ cover_image_url: parsed.data.coverUrl })
    .eq("id", parsed.data.tripId)
    .select("id")
    .maybeSingle();
  if (error) return { error: "You don't have permission to change the cover." };
  if (!updated) return { error: "That trip could not be found or edited." };

  revalidatePath(`/app/trips/${parsed.data.tripId}`);
  revalidatePath(`/app/trips/${parsed.data.tripId}/settings`);
  return { ok: true };
}

/* ------------------------- Invitations ------------------------- */
export async function searchUsersAction(
  _prev: SearchState,
  formData: FormData,
): Promise<SearchState> {
  const parsed = z
    .object({
      tripId: z.string().uuid(),
      query: z
        .string()
        .trim()
        .min(2)
        .max(80)
        .regex(/^[\p{L}\p{N}\s@._-]+$/u, "Search using a name or unique ID."),
    })
    .safeParse({
      tripId: formData.get("tripId"),
      query: formData.get("query"),
    });
  if (!parsed.success) {
    const rawQuery = String(formData.get("query") ?? "").trim();
    return rawQuery.length < 2 ? { results: [] } : { error: parsed.error.issues[0].message };
  }
  const tripId = parsed.data.tripId;
  const query = parsed.data.query.replace(/^@/, "");
  if (query.length < 2) return { results: [] };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };

  const { data: trip } = await supabase.from("trips").select("group_id").eq("id", tripId).maybeSingle();
  if (!trip) return { error: "That trip is not available." };
  const { data: membership } = await supabase
    .from("trip_members")
    .select("role,participation_status")
    .eq("trip_id", tripId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (membership?.participation_status !== "going" || !["owner", "admin"].includes(membership.role)) {
    return { error: "You don't have permission to invite people to this trip." };
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("id, name, public_id, avatar_url")
    .or(`public_id.ilike.%${query}%,name.ilike.%${query}%`)
    .limit(8);
  if (error) return { error: "Search failed. Please try again." };

  return {
    results: (data ?? [])
      .filter((p) => p.id !== user?.id)
      .map((p) => ({
        id: p.id,
        name: p.name,
        publicId: p.public_id,
        avatarUrl: p.avatar_url,
      })),
  };
}

export async function sendInvitationAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const parsed = z
    .object({
      tripId: z.string().uuid(),
      inviteeId: z.string().uuid(),
      role: z.enum(["treasurer", "member"]).default("member"),
    })
    .safeParse({
      tripId: formData.get("tripId"),
      inviteeId: formData.get("inviteeId"),
      role: formData.get("role") ?? "member",
    });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };

  const { error } = await supabase.rpc("create_trip_invitation", {
    p_trip_id: parsed.data.tripId,
    p_invitee_id: parsed.data.inviteeId,
    p_role: parsed.data.role,
  });
  if (error) {
    return { error: "That person may already be invited or a member." };
  }

  revalidatePath(`/app/trips/${parsed.data.tripId}/members`);
  revalidatePath("/app/invitations");
  return { ok: true };
}

export async function cancelInvitationAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const parsed = z
    .object({ tripId: z.string().uuid(), inviteId: z.string().uuid() })
    .safeParse({ tripId: formData.get("tripId"), inviteId: formData.get("inviteId") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data: result, error } = await supabase.rpc("cancel_trip_invitation", {
    p_invitation_id: parsed.data.inviteId,
    p_trip_id: parsed.data.tripId,
  });
  if (error) return { error: "We couldn't cancel this invitation. Please try again." };
  const message = invitationResultMessage(result as InvitationResult);
  if (message) return { error: message };

  revalidatePath(`/app/trips/${parsed.data.tripId}/members`);
  return { ok: true };
}

/* ------------------------- Members ------------------------- */
export async function updateMemberRoleAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const parsed = z
    .object({
      tripId: z.string().uuid(),
      userId: z.string().uuid(),
      role: z.enum(["admin", "treasurer", "member"]),
    })
    .safeParse({
      tripId: formData.get("tripId"),
      userId: formData.get("userId"),
      role: formData.get("role"),
    });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };

  const { data: trip } = await supabase
    .from("trips")
    .select("group_id, created_by")
    .eq("id", parsed.data.tripId)
    .maybeSingle();
  if (!trip) return { error: "Trip not found." };
  if (parsed.data.userId === trip.created_by) {
    return { error: "The trip creator's role can't be changed." };
  }

  const { data: result, error } = await supabase.rpc("update_trip_member_role", {
    p_trip_id: parsed.data.tripId,
    p_user_id: parsed.data.userId,
    p_role: parsed.data.role,
  });
  if (error || result !== "updated") {
    return { error: result === "host_protected" ? "The trip Host's role can't be changed." : "You don't have permission to change this role." };
  }
  revalidatePath(`/app/trips/${parsed.data.tripId}/members`);
  return { ok: true };
}

export async function removeMemberAction(
  _prev: ManageState,
  formData: FormData,
): Promise<ManageState> {
  const parsed = z
    .object({ tripId: z.string().uuid(), userId: z.string().uuid() })
    .safeParse({ tripId: formData.get("tripId"), userId: formData.get("userId") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Please sign in again." };

  const { data: trip } = await supabase
    .from("trips")
    .select("group_id, created_by")
    .eq("id", parsed.data.tripId)
    .maybeSingle();
  if (!trip) return { error: "Trip not found." };
  if (parsed.data.userId === trip.created_by) {
    return { error: "The trip creator can't be removed." };
  }

  const { data: result, error } = await supabase.rpc("remove_trip_member", {
    p_trip_id: parsed.data.tripId,
    p_user_id: parsed.data.userId,
  });
  if (error || result !== "removed") {
    return { error: result === "host_protected" ? "The trip Host can't be removed." : "You don't have permission to remove this member." };
  }
  revalidatePath(`/app/trips/${parsed.data.tripId}/members`);
  return { ok: true };
}
