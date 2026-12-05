"use client";

// The original photo of a record: a small thumbnail; tap to see it full size.
// The bucket is private, so we ask for a short-lived signed link. Doctors never see photos.
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useLang } from "./lang";

export default function PhotoThumb({ path }: { path: string }) {
  const { t } = useLang();
  const [url, setUrl] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let cancelled = false;
    supabase?.storage
      .from("records")
      .createSignedUrl(path, 3600)
      .then(({ data }) => !cancelled && setUrl(data?.signedUrl ?? null));
    return () => {
      cancelled = true;
    };
  }, [path]);

  // No link (offline, or the file is missing): show nothing rather than a broken image.
  if (!url) return <span aria-hidden className="size-14 shrink-0 animate-pulse rounded-xl bg-background ring-1 ring-line" />;

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        aria-label={t.add.viewPhoto}
        className="size-14 shrink-0 overflow-hidden rounded-xl ring-1 ring-line active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- signed storage URL */}
        <img src={url} alt="" className="size-full object-cover" />
      </button>
      <dialog
        ref={dialog}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="m-auto max-h-[92vh] w-[min(96vw,48rem)] overflow-hidden rounded-2xl bg-surface p-0 backdrop:bg-black/70"
      >
        <div className="flex items-center justify-between border-b border-line px-4 py-2">
          <span className="text-sm font-medium">{t.add.photoAlt}</span>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="min-h-11 px-2 text-sm font-medium text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-primary"
          >
            {t.add.closePhoto}
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- signed storage URL */}
        <img src={url} alt={t.add.photoAlt} className="max-h-[78vh] w-full overflow-auto object-contain" />
      </dialog>
    </>
  );
}
