export type InvitationResult =
  | "accepted"
  | "declined"
  | "cancelled"
  | "already_member"
  | "expired"
  | "unavailable"
  | "not_found"
  | "not_allowed"
  | "not_authenticated"
  | "trip_not_found";

export function invitationResultMessage(result: InvitationResult): string | null {
  switch (result) {
    case "accepted":
    case "declined":
    case "cancelled":
      return null;
    case "already_member":
      return "You're already a member of this trip.";
    case "expired":
      return "This invitation has expired.";
    case "unavailable":
    case "not_found":
      return "This invitation is no longer available.";
    case "not_allowed":
      return "You don't have permission to manage this invitation.";
    case "not_authenticated":
      return "Please sign in again.";
    case "trip_not_found":
      return "That trip no longer exists.";
  }
}

/** Split a centavo target exactly, assigning any remainder one cent at a time. */
export function equalContributionTargets(totalCentavos: number, memberCount: number): number[] {
  if (!Number.isSafeInteger(totalCentavos) || totalCentavos < 0 || !Number.isInteger(memberCount) || memberCount <= 0) {
    return [];
  }
  const base = Math.floor(totalCentavos / memberCount);
  const remainder = totalCentavos % memberCount;
  return Array.from({ length: memberCount }, (_, index) => base + (index < remainder ? 1 : 0));
}

