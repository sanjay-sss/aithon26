"use client";

// The review screen: the AI's reading of one document, editable, before anything is used (CORE 1).
// Nothing reaches a summary, share or chat until the caregiver confirms it here.
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, SectionCard } from "@/components/ui/Card";
import { useLang } from "@/components/ui/lang";
import { Sparkle } from "@/components/ui/Sparkle";
import type { ExtractResult, RecordDraft } from "@/lib/api-client";
import type { Allergy, Condition, FollowUp, Lang, Medicine, RecordType, Test } from "@/lib/types";

const input =
  "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base focus-visible:outline-2 focus-visible:outline-primary";
const TYPES: RecordType[] = ["discharge_summary", "prescription", "lab_report", "pharmacy_bill", "other"];

export default function RecordReview({
  read,
  note,
  busy,
  error,
  onSave,
}: {
  read: ExtractResult;
  note: string;
  busy: boolean;
  error: boolean;
  onSave: (draft: RecordDraft, status: "confirmed" | "ai_read") => void;
}) {
  const { t } = useLang();
  const [provider, setProvider] = useState(read.provider ?? "");
  const [type, setType] = useState<RecordType>(read.type);
  const [date, setDate] = useState(read.record_date ?? "");
  const [language] = useState<Lang>(read.language);
  const [meds, setMeds] = useState<Medicine[]>(read.extracted.medicines);
  const [conds, setConds] = useState<Condition[]>(read.extracted.conditions);
  const [allergies, setAllergies] = useState<Allergy[]>(read.extracted.allergies);
  const [tests, setTests] = useState<Test[]>(read.extracted.tests);
  const [follow, setFollow] = useState<FollowUp[]>(read.extracted.follow_up);

  const found = meds.length + conds.length + allergies.length + tests.length + follow.length;
  const empty = found === 0;
  const needGeneric = meds.filter((m) => !m.generic?.trim()).length;
  // The photo next to the AI's reading, so each item can be checked against it.
  // Not revoked on unmount: React dev mode runs effects twice and would drop the image; one URL per added record is negligible.
  const [photoUrl] = useState(() => URL.createObjectURL(read.photo));
  const needProvider = !provider.trim();

  const draft = (): RecordDraft => ({
    provider,
    type,
    record_date: date || null,
    language,
    extracted: {
      medicines: meds.map((m) => ({ ...m, generic: m.generic?.trim() ? m.generic.trim() : null })),
      conditions: conds,
      allergies,
      tests,
      follow_up: follow,
    },
    caregiver_note: note || null,
    photo: read.photo,
  });

  const patch = <T,>(list: T[], set: (v: T[]) => void, i: number, part: Partial<T>) =>
    set(list.map((x, j) => (j === i ? { ...x, ...part } : x)));
  const drop = <T,>(list: T[], set: (v: T[]) => void, i: number) => set(list.filter((_, j) => j !== i));

  return (
    <div className="flex flex-col gap-4">
      <details className="group rounded-2xl border border-stamp/25 bg-notice/50">
        <summary className="flex cursor-pointer list-none items-center gap-3 p-3 marker:hidden [&::-webkit-details-marker]:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the chosen photo */}
          <img src={photoUrl} alt={t.add.photoAlt} className="size-16 shrink-0 rounded-lg border border-line object-cover" />
          <span className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-notice-ink">
              <Sparkle /> {t.add.aiBadge}
            </span>
            <span className="mt-0.5 block text-sm font-medium text-ink">
              {t.add.aiFound(found)}
              {needGeneric > 0 && <span className="text-check"> · {t.add.aiNeedsGeneric(needGeneric)}</span>}
            </span>
            <span className="mt-0.5 block text-xs leading-snug text-muted">{t.add.aiReviewNote}</span>
          </span>
          <span aria-hidden className="text-muted transition-transform group-open:rotate-180">⌄</span>
        </summary>
        {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the chosen photo */}
        <img src={photoUrl} alt={t.add.photoAlt} className="mx-3 mb-3 max-h-[60vh] w-[calc(100%-1.5rem)] rounded-xl border border-line object-contain" />
      </details>

      <Card>
        <Field label={t.add.provider}>
          <input className={input} value={provider} onChange={(e) => setProvider(e.target.value)} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t.add.date}>
            <input className={input} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label={t.add.type}>
            <select className={input} value={type} onChange={(e) => setType(e.target.value as RecordType)}>
              {TYPES.map((k) => (
                <option key={k} value={k}>
                  {t.recordTypes[k]}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </Card>

      {empty && <p className="text-sm text-muted">{t.recordsUi.noFacts}</p>}

      {meds.length > 0 && (
        <SectionCard title={t.add.medicines}>
          {meds.map((m, i) => (
            <Item key={i} source={m.source_text} onRemove={() => drop(meds, setMeds, i)}>
              <Field label={t.add.medName}>
                <input className={input} value={m.name} onChange={(e) => patch(meds, setMeds, i, { name: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t.add.doseLabel}>
                  <input className={`${input} tabular-nums`} value={m.dose} onChange={(e) => patch(meds, setMeds, i, { dose: e.target.value })} />
                </Field>
                <Field label={t.add.freqLabel}>
                  <input className={`${input} tabular-nums`} value={m.frequency} onChange={(e) => patch(meds, setMeds, i, { frequency: e.target.value })} />
                </Field>
              </div>
              <Field label={t.add.genericLabel}>
                <input
                  className={`${input} ${m.generic?.trim() ? "" : "border-check bg-check-soft"}`}
                  value={m.generic ?? ""}
                  placeholder={t.add.genericPlaceholder}
                  onChange={(e) => patch(meds, setMeds, i, { generic: e.target.value })}
                />
              </Field>
            </Item>
          ))}
        </SectionCard>
      )}

      {allergies.length > 0 && (
        <SectionCard title={t.add.allergies}>
          {allergies.map((a, i) => (
            <Item key={i} source={a.source_text} onRemove={() => drop(allergies, setAllergies, i)}>
              <input className={input} value={a.name} onChange={(e) => patch(allergies, setAllergies, i, { name: e.target.value })} />
            </Item>
          ))}
        </SectionCard>
      )}

      {conds.length > 0 && (
        <SectionCard title={t.recordsUi.conditions}>
          {conds.map((c, i) => (
            <Item key={i} source={c.source_text} onRemove={() => drop(conds, setConds, i)}>
              <input className={input} value={c.name} onChange={(e) => patch(conds, setConds, i, { name: e.target.value })} />
            </Item>
          ))}
        </SectionCard>
      )}

      {tests.length > 0 && (
        <SectionCard title={t.recordsUi.tests}>
          {tests.map((k, i) => (
            <Item key={i} source={k.source_text} onRemove={() => drop(tests, setTests, i)}>
              <Field label={t.add.testName}>
                <input className={input} value={k.name} onChange={(e) => patch(tests, setTests, i, { name: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={t.add.testValue}>
                  <input className={`${input} tabular-nums`} value={k.value} onChange={(e) => patch(tests, setTests, i, { value: e.target.value })} />
                </Field>
                <Field label={t.add.testUnit}>
                  <input className={input} value={k.unit} onChange={(e) => patch(tests, setTests, i, { unit: e.target.value })} />
                </Field>
              </div>
            </Item>
          ))}
        </SectionCard>
      )}

      {follow.length > 0 && (
        <SectionCard title={t.recordsUi.followUps}>
          {follow.map((f, i) => (
            <Item key={i} source={f.source_text} onRemove={() => drop(follow, setFollow, i)}>
              <Field label={t.add.followText}>
                <input className={input} value={f.text} onChange={(e) => patch(follow, setFollow, i, { text: e.target.value })} />
              </Field>
            </Item>
          ))}
        </SectionCard>
      )}

      {needProvider && <p className="text-sm text-muted">{t.recordsUi.providerRequired}</p>}
      {error && <p role="alert" className="rounded-lg bg-notice px-3 py-2 text-sm text-notice-ink">{t.recordsUi.saveError}</p>}

      <div className="flex flex-col gap-2">
        <Button disabled={busy || needProvider} onClick={() => onSave(draft(), "confirmed")}>
          {t.common.confirm}
        </Button>
        <Button variant="secondary" disabled={busy} onClick={() => onSave(draft(), "ai_read")}>
          {t.recordsUi.saveLater}
        </Button>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="mb-3 block last:mb-0">
      <span className="mb-1 block text-sm text-muted">{label}</span>
      {children}
    </label>
  );
}

/** One extracted fact: what was read, the original text it came from, and a way to drop a wrong one. */
function Item({ source, onRemove, children }: { source: string; onRemove: () => void; children: React.ReactNode }) {
  const { t } = useLang();
  return (
    <div className="rounded-lg border border-line p-3">
      {children}
      {source && (
        <p className="mt-2 whitespace-pre-wrap rounded border-l-4 border-stamp/40 bg-notice/50 px-2 py-1 text-sm text-muted">
          <span className="font-medium">{t.recordsUi.fromDocument}: </span>
          {source}
        </p>
      )}
      <button type="button" onClick={onRemove} className="mt-2 min-h-11 text-sm font-medium text-primary underline underline-offset-4">
        {t.recordsUi.remove}
      </button>
    </div>
  );
}
