import { SUPABASE_URL } from "@/lib/supabase/config";

/**
 * Only persist public URLs that point at the expected object and folder in our
 * own Supabase project. This prevents a crafted form submission from storing
 * an unrelated tracking or executable URL in a profile or trip record.
 */
export function isOwnedPublicStorageUrl(
  value: string,
  bucket: "avatars" | "trip-covers",
  folder: string,
) {
  try {
    const candidate = new URL(value);
    const project = new URL(SUPABASE_URL);
    const expectedPrefix = `/storage/v1/object/public/${bucket}/${folder}/`;

    return (
      candidate.protocol === "https:" &&
      candidate.origin === project.origin &&
      candidate.pathname.startsWith(expectedPrefix) &&
      candidate.pathname.length > expectedPrefix.length &&
      candidate.username === "" &&
      candidate.password === ""
    );
  } catch {
    return false;
  }
}
