"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { UploadSimple } from "@phosphor-icons/react";
import { createClient } from "@/lib/supabase/client";

type PersistState = { error?: string; ok?: boolean };
type ImageBucket = "avatars" | "trip-covers";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_EXTENSIONS: Record<string, string> = {
  "image/avif": "avif",
  "image/gif": "gif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

export function ImageUpload({
  bucket,
  folder,
  fieldName,
  extraFields = {},
  action,
  label = "Upload image",
}: {
  bucket: ImageBucket;
  folder: string;
  fieldName: string;
  extraFields?: Record<string, string>;
  action: (prev: PersistState, fd: FormData) => Promise<PersistState>;
  label?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const extension = IMAGE_EXTENSIONS[file.type];
    if (!extension) {
      setError("Choose a JPG, PNG, WebP, AVIF, or GIF image.");
      e.target.value = "";
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError("Choose an image smaller than 5 MB.");
      e.target.value = "";
      return;
    }
    setBusy(true);
    setError(null);

    const supabase = createClient();
    const path = `${folder}/${crypto.randomUUID()}.${extension}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(path, file, {
          cacheControl: "3600",
          contentType: file.type,
          upsert: false,
        });
      if (uploadError) {
        setError("Upload failed. Please try again.");
        return;
      }

      const { data } = supabase.storage.from(bucket).getPublicUrl(path);
      const fd = new FormData();
      for (const [key, value] of Object.entries(extraFields)) fd.append(key, value);
      fd.append(fieldName, data.publicUrl);
      const result = await action({}, fd);
      if (result?.error) {
        await supabase.storage.from(bucket).remove([path]);
        setError(result.error);
        return;
      }
      router.refresh();
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={busy}
        className="inline-flex items-center gap-1.5 rounded-control border-[2.5px] border-line bg-surface px-4 py-2 text-sm font-semibold text-text ring-1 ring-border-strong transition-colors hover:bg-surface-2 disabled:opacity-60"
      >
        <UploadSimple size={16} weight="bold" />
        {busy ? "Uploading..." : label}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="hidden"
      />
      {error && (
        <p role="alert" className="mt-2 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
