"use client";

// Dashboard (home). One look at the patient: what is on record, what to look at together, and every record in order.
// Reads the same confirmed-records summary the doctor gets, so nothing here can disagree with the share.
import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { fmtDate } from "@/components/ui/Cited";
import { useLang } from "@/components/ui/lang";
import { Stamp } from "@/components/ui/Stamp";
import { getRecords, getSummary } from "@/lib/api-client";
import { CAREGIVER, PATIENT } from "@/lib/patient";
import type { MedicalRecord, Summary } from "@/lib/types";

type Data = { lang: string; summary?: Summary; records?: MedicalRecord[]; error?: boolean };

export default function Dashboard() {
  const { t, lang } = useLang();
  const d = t.dash;
  const [data, setData] = useState<Data | null>(null);
  const loading = data?.lang !== lang;

  useEffect(() => {
    let cancelled = false;
    Promise.all([getSummary("new_specialist", lang), getRecords()])
      .then(([summary, records]) => !cancelled && setData({ lang, summary, records }))
      .catch((err) => {
        console.error("[dashboard]", err);
        if (!cancelled) setData({ lang, error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [lang]);

  const ready = !loading && data?.summary && data.records ? { s: data.summary, records: data.records } : null;
  const s = ready?.s;
  const records = ready?.records ?? [];
  const confirmed = records.filter((r) => r.status === "confirmed").length;
  const unchecked = records.length - confirmed;
  const thinners = s?.medicines.filter((m) => m.high_attention) ?? [];
  const others = s?.medicines.filter((m) => !m.high_attention) ?? [];
  const timeline = [...records].sort((a, b) => (a.record_date ?? "").localeCompare(b.record_date ?? ""));

  return (
    <div data-wide className="flex flex-col gap-6">
      {/* Who */}
      <header>
        <p className="text-sm text-muted">
          {d.overview} · {t.landing.caregiver}: {CAREGIVER.name}
        </p>
        <h1 className="mt-0.5 text-[28px] font-semibold leading-tight tracking-tight sm:text-3xl">
          {PATIENT.name}, {PATIENT.age}
        </h1>
        <div className="mt-2 flex flex-wrap gap-2 text-sm">
          <span className="rounded-full bg-surface px-3 py-1 ring-1 ring-line">
            {t.landing.bloodGroup} <b className="font-semibold">{PATIENT.blood_group}</b>
          </span>
          <a href={`tel:${PATIENT.emergency_contact.phone.replace(/\s/g, "")}`} className="rounded-full bg-surface px-3 py-1 ring-1 ring-line hover:bg-primary-soft">
            {PATIENT.emergency_contact.name} · <span className="tabular-nums">{PATIENT.emergency_contact.phone}</span>
          </a>
        </div>
      </header>

      {/* One tap */}
      <Link
        href="/visit?type=emergency"
        className="group relative overflow-hidden rounded-3xl bg-primary p-5 text-white shadow-lg shadow-primary/20 transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:p-6"
      >
        <span aria-hidden className="absolute -right-10 -top-10 size-40 rounded-full bg-white/10" />
        <span aria-hidden className="absolute -bottom-16 right-10 size-32 rounded-full bg-white/5" />
        <span className="relative flex items-center justify-between gap-4">
          <span>
            <span className="block text-2xl font-semibold tracking-tight">{t.home.emergency}</span>
            <span className="mt-1 block max-w-xl text-sm leading-relaxed text-white/85">{t.home.emergencySub}</span>
          </span>
          <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-primary transition-transform group-hover:translate-x-0.5">
            <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </span>
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <ButtonLink href="/visit" variant="secondary" className="min-h-12">{t.home.prepare}</ButtonLink>
        <ButtonLink href="/records/new" variant="secondary" className="min-h-12">{t.home.addRecord}</ButtonLink>
      </div>

      {data?.error && <p className="rounded-xl bg-notice p-4 text-sm text-notice-ink">{t.summary.loadError}</p>}

      {/* At a glance: plain rows, not score tiles (the spec forbids scores). */}
      <section aria-label={d.overview} className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface lg:grid lg:grid-cols-4 lg:divide-x lg:divide-y-0">
        <Glance href="/records" label={d.recordsTile} value={ready ? String(records.length) : "–"} sub={ready ? d.recordsSub(confirmed, unchecked) : undefined} />
        <Glance href="/visit" label={d.medicinesTile} value={ready ? String(s!.medicines.length) : "–"} sub={ready ? d.medicinesSub(thinners.length) : undefined} />
        <Glance href="/visit" label={d.gapsTile} value={ready ? String(s!.gaps.length) : "–"} sub={d.gapsSub} />
        <Glance
          href="/visit?type=emergency"
          label={d.allergiesTile}
          value={ready ? (s!.allergies.length ? s!.allergies.map((a) => a.name).join(", ") : d.allergiesNone) : "–"}
          sub={d.allergiesSub}
        />
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="flex flex-col gap-6 lg:col-span-3">
          {/* Medicines */}
          <Panel title={d.currentMedicines} action={<Link href="/visit" className="text-sm font-medium text-primary underline-offset-4 hover:underline">{d.viewAll}</Link>}>
            {!ready && !data?.error && <p className="text-sm text-muted">{t.common.loading}</p>}
            {ready && (
              <div className="flex flex-col gap-4">
                {thinners.length > 0 && (
                  <MedGroup label={t.summary.bloodThinners} items={thinners} />
                )}
                {others.length > 0 && (
                  <MedGroup label={thinners.length > 0 ? t.summary.otherMedicines : undefined} items={others} />
                )}
              </div>
            )}
          </Panel>

          {/* Gaps */}
          <Panel title={t.summary.gaps} action={<Link href="/visit" className="text-sm font-medium text-primary underline-offset-4 hover:underline">{d.openSummary}</Link>}>
            {ready && s!.gaps.length === 0 && <p className="text-sm text-muted">{d.gapsNone}</p>}
            {ready && s!.gaps.length > 0 && (
              <ul className="flex flex-col gap-2">
                {s!.gaps.map((g, i) => (
                  <li key={i} className="rounded-lg bg-primary-soft p-3 text-sm leading-relaxed">{g.message}</li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* Timeline */}
          <Panel title={d.timeline} sub={d.timelineSub}>
            {!ready && !data?.error && <p className="text-sm text-muted">{t.common.loading}</p>}
            <ol className="relative flex flex-col gap-4 border-l-2 border-line pl-5">
              {timeline.map((r) => (
                <li key={r.id} className="relative">
                  <span aria-hidden className={`absolute -left-[27px] top-1.5 size-3 rounded-full border-2 border-surface ${r.status === "confirmed" ? "bg-ok" : "bg-stamp"}`} />
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium">{t.recordTypes[r.type]}</p>
                      <p className="text-sm text-muted">{r.provider} · {fmtDate(r.record_date)}</p>
                      {r.status !== "confirmed" && <div className="mt-1"><Badge tone="unchecked">{t.records.aiRead}</Badge></div>}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </Panel>
        </div>
      </div>

      <p className="text-sm text-muted">{d.updated}. {t.common.footer}</p>
    </div>
  );
}

function Glance({ href, label, value, sub }: { href: string; label: string; value: string; sub?: string }) {
  return (
    <Link href={href} className="flex min-h-14 items-center justify-between gap-3 px-4 py-3 hover:bg-primary-soft focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        {sub && <span className="block text-xs leading-snug text-muted">{sub}</span>}
      </span>
      <span className="flex shrink-0 items-center gap-1.5">
        <span className="max-w-[9rem] truncate text-right font-semibold text-primary">{value}</span>
        <svg aria-hidden viewBox="0 0 24 24" className="size-4 text-muted" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 6l6 6-6 6" />
        </svg>
      </span>
    </Link>
  );
}

function Panel({ title, sub, action, children }: { title: string; sub?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{title}</h2>
          {sub && <p className="text-sm text-muted">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

function MedGroup({ label, items }: { label?: string; items: Summary["medicines"] }) {
  return (
    <div>
      {label && <h3 className="mb-1 text-sm font-medium text-muted">{label}</h3>}
      <ul className="divide-y divide-line">
        {items.map((m, i) => (
          <li key={i} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="font-medium">
                {m.generic} <span className="tabular-nums">{m.dose}</span>
                {m.frequency && <span className="text-sm font-normal tabular-nums text-muted"> · {m.frequency}</span>}
              </p>
              {m.name.trim().toLowerCase() !== m.generic.trim().toLowerCase() && <p className="text-sm text-muted">{m.name}</p>}
            </div>
            <Stamp provider={m.provider} date={m.record_date} />
          </li>
        ))}
      </ul>
    </div>
  );
}
