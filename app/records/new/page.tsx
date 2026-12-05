"use client";

// Add record → AI reads → caregiver checks → confirm (CORE 1, demo beat 2).
// The photo is resized in the browser (extractRecord), nothing is saved until the review screen.
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import RecordReview from "@/components/screens/RecordReview";
import { Button } from "@/components/ui/Button";
import MicButton from "@/components/ui/MicButton";
import { Card, PageTitle } from "@/components/ui/Card";
import { useLang } from "@/components/ui/lang";
import { Sparkle } from "@/components/ui/Sparkle";
import { extractRecord, saveRecord, type ExtractResult, type RecordDraft } from "@/lib/api-client";

type Step = { name: "pick" } | { name: "reading"; preview: string } | { name: "readError" } | { name: "review"; read: ExtractResult };

export default function AddRecord() {
  const { t } = useLang();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState("");
  const [step, setStep] = useState<Step>({ name: "pick" });
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setStep({ name: "reading", preview: URL.createObjectURL(file) });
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
    if (camRef.current) camRef.current.value = "";
  };

  if (step.name === "reading") return <Reading preview={step.preview} />;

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
          <span className="flex gap-2">
            <input
              className="min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base focus-visible:outline-2 focus-visible:outline-primary"
              value={note}
              maxLength={300}
              placeholder={t.records.notePlaceholder}
              onChange={(e) => setNote(e.target.value)}
            />
            <MicButton value={note} onChange={(v) => setNote(v.slice(0, 300))} />
          </span>
          <span className="mt-1 block text-sm text-muted">{t.records.noteHelp}</span>
        </label>
      </Card>

      {/* Camera opens the camera straight away on phones (capture); Gallery opens the photo picker. */}
      <input ref={camRef} type="file" accept="image/*" capture="environment" className="sr-only" tabIndex={-1} onChange={(e) => onFile(e.target.files?.[0])} />
      <input ref={fileRef} type="file" accept="image/*" className="sr-only" tabIndex={-1} onChange={(e) => onFile(e.target.files?.[0])} />
      <div className="grid gap-3 sm:grid-cols-2">
        <PickButton onClick={() => camRef.current?.click()} primary title={t.add.camera} sub={t.add.cameraSub} icon="M4 8h3l2-3h6l2 3h3v11H4z M12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" />
        <PickButton onClick={() => fileRef.current?.click()} title={t.add.gallery} sub={t.add.gallerySub} icon="M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4 M9 9h.01" />
      </div>
      <p className="text-center text-sm text-muted">{t.add.demoHint}</p>

      {step.name === "readError" && (
        <Button variant="secondary" onClick={reset}>
          {t.recordsUi.retry}
        </Button>
      )}
    </div>
  );
}

/** While the AI reads: the photo with a scanning line, and what the AI is doing (one call; the steps cycle). */
function Reading({ preview }: { preview: string }) {
  const { t } = useLang();
  const steps = t.add.aiSteps;
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => (n + 1) % steps.length), 2200);
    return () => clearInterval(id);
  }, [steps.length]);

  return (
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-5 pt-4 text-center">
      <div className="relative w-44 overflow-hidden rounded-2xl border border-line bg-background shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the chosen photo */}
        <img src={preview} alt={t.add.photoAlt} className="aspect-[3/4] w-full object-cover" />
        <span aria-hidden className="absolute inset-x-0 h-0.5 animate-[scan_1.8s_ease-in-out_infinite_alternate] bg-stamp shadow-[0_0_12px_2px] shadow-stamp/60 motion-reduce:hidden" />
      </div>
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-notice px-2.5 py-1 text-xs font-semibold text-notice-ink">
          <Sparkle /> {t.add.aiBadge}
        </span>
        <h1 className="mt-2 text-lg font-semibold">{t.add.reading}</h1>
      </div>
      <ol className="flex w-full max-w-sm flex-col gap-2 text-left">
        {steps.map((label, n) => (
          <li
            key={label}
            className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors ${
              n === i ? "border-stamp/30 bg-notice text-notice-ink" : "border-line text-muted"
            }`}
          >
            <span aria-hidden className={`size-2 shrink-0 rounded-full ${n === i ? "animate-pulse bg-stamp" : "bg-line"}`} />
            {label}
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted">{t.add.readingSub}</p>
    </div>
  );
}

function PickButton({ onClick, title, sub, icon, primary }: { onClick: () => void; title: string; sub: string; icon: string; primary?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex min-h-32 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-4 text-center transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
        primary ? "border-primary bg-primary text-white" : "border-dashed border-primary/30 bg-surface hover:bg-primary-soft"
      }`}
    >
      <span aria-hidden className={`mb-1 grid size-12 place-items-center rounded-full ${primary ? "bg-white/15" : "bg-primary-soft text-primary"}`}>
        <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={icon} /></svg>
      </span>
      <span className="text-base font-semibold">{title}</span>
      <span className={`text-sm ${primary ? "text-white/85" : "text-muted"}`}>{sub}</span>
    </button>
  );
}
