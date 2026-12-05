"use client";

// Add record → AI reads → caregiver checks → confirm (CORE 1, demo beat 2).
// The photo is resized in the browser (extractRecord), nothing is saved until the review screen.
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import RecordReview from "@/components/screens/RecordReview";
import { Button } from "@/components/ui/Button";
import { Card, PageTitle } from "@/components/ui/Card";
import { useLang } from "@/components/ui/lang";
import { extractRecord, saveRecord, type ExtractResult, type RecordDraft } from "@/lib/api-client";

type Step = { name: "pick" } | { name: "reading" } | { name: "readError" } | { name: "review"; read: ExtractResult };

export default function AddRecord() {
  const { t } = useLang();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const [step, setStep] = useState<Step>({ name: "pick" });
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setStep({ name: "reading" });
    try {
      setStep({ name: "review", read: await extractRecord(file, note) });
    } catch (err) {
      console.error("[extractRecord]", err);
      setStep({ name: "readError" });
    }
  }

  async function onSave(draft: RecordDraft, status: "confirmed" | "ai_read") {
    setBusy(true);
    setSaveError(false);
    try {
      await saveRecord(draft, status);
      router.push("/records?saved=1");
    } catch (err) {
      console.error("[saveRecord]", err);
      setSaveError(true);
      setBusy(false);
    }
  }

  const reset = () => {
    setStep({ name: "pick" });
    if (fileRef.current) fileRef.current.value = "";
  };

  if (step.name === "reading")
    return (
      <div role="status" className="flex flex-col items-center gap-3 pt-20 text-center">
        <div className="size-14 animate-spin rounded-full border-4 border-line border-t-primary motion-reduce:animate-none" />
        <h1 className="font-semibold">{t.add.reading}</h1>
        <p className="text-sm text-muted">{t.add.readingSub}</p>
      </div>
    );

  if (step.name === "review")
    return (
      <div>
        <PageTitle sub={t.add.reviewSub}>{t.add.reviewTitle}</PageTitle>
        <RecordReview read={step.read} note={note} busy={busy} error={saveError} onSave={onSave} />
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <PageTitle sub={t.add.pickSub}>{t.add.pickTitle}</PageTitle>

      <p className="rounded-lg bg-notice px-3 py-2 text-sm text-notice-ink">{t.records.aiNotice}</p>

      {step.name === "readError" && (
        <p role="alert" className="rounded-lg bg-notice px-3 py-2 text-sm text-notice-ink">
          {t.recordsUi.readError}
        </p>
      )}

      <Card>
        <label className="block">
          <span className="mb-1 block text-sm text-muted">{t.records.noteLabel}</span>
          <input
            className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base focus-visible:outline-2 focus-visible:outline-primary"
            value={note}
            maxLength={300}
            placeholder={t.records.notePlaceholder}
            onChange={(e) => setNote(e.target.value)}
          />
          <span className="mt-1 block text-sm text-muted">{t.records.noteHelp}</span>
        </label>
      </Card>

      <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => onFile(e.target.files?.[0])} />
      <button
        type="button"
        onClick={() => fileRef.current?.click()}
        className="grid min-h-52 place-items-center rounded-2xl border-2 border-dashed border-primary/30 bg-surface p-5 text-center hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <span className="flex flex-col items-center">
          <span aria-hidden className="mb-3 grid size-14 place-items-center rounded-full bg-primary-soft text-primary">
            <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
              <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
              <circle cx="12" cy="13" r="3.5" />
            </svg>
          </span>
          <span className="block text-lg font-semibold">{t.add.takePhoto}</span>
          <span className="block text-sm text-muted">{t.add.demoHint}</span>
        </span>
      </button>

      {step.name === "readError" && (
        <Button variant="secondary" onClick={reset}>
          {t.recordsUi.retry}
        </Button>
      )}
    </div>
  );
}
