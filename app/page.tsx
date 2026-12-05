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
      {/* Phone: the patient's file card */}
      <section className="relative overflow-hidden rounded-3xl border border-line bg-surface p-4 pl-5 lg:hidden">
        <span aria-hidden className="absolute inset-y-0 left-0 w-1 bg-line" />
        <div className="flex items-center gap-3">
          <div aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-background text-xl font-semibold text-ink ring-1 ring-line">
            {PATIENT.name.split(" ").map((w) => w[0]).join("")}
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold leading-tight tracking-tight">
              {PATIENT.name}, {PATIENT.age}
            </h1>
            <p className="text-sm text-muted">
              {t.landing.bloodGroup} {PATIENT.blood_group} · {t.landing.caregiver}: {CAREGIVER.name}
            </p>
          </div>
        </div>
        {s && s.conditions.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {s.conditions.map((c, i) => (
              <span key={i} className="rounded-full bg-background px-2.5 py-1 text-xs font-medium ring-1 ring-line">
                {c.name}
              </span>
            ))}
          </div>
        )}
        <a
          href={`tel:${PATIENT.emergency_contact.phone.replace(/\s/g, "")}`}
          className="mt-3 flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-background px-4 py-2 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-primary"
        >
          <span className="min-w-0">
            <span className="block text-xs text-muted">{t.landing.emergencyContact}</span>
            <span className="block truncate text-sm font-medium">{PATIENT.emergency_contact.name}</span>
            <span className="block font-mono text-sm">{PATIENT.emergency_contact.phone}</span>
          </span>
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-ok text-white">
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z" /></svg>
          </span>
        </a>
      </section>

      {/* Desktop: who */}
      <header className="hidden flex-wrap items-end justify-between gap-4 lg:flex">
        <div>
          <p className="text-sm text-muted">
            {d.overview} · {t.landing.caregiver}: {CAREGIVER.name}
          </p>
          <h1 className="mt-0.5 text-3xl font-semibold tracking-tight">
            {PATIENT.name}, {PATIENT.age}
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span>{t.landing.bloodGroup} <b className="font-medium text-ink">{PATIENT.blood_group}</b></span>
            <span>{t.landing.emergencyContact}: <b className="font-medium text-ink">{PATIENT.emergency_contact.name}</b> <span className="font-mono">{PATIENT.emergency_contact.phone}</span></span>
          </p>
        </div>
        <div className="flex gap-2">
          <ButtonLink href="/records/new" variant="secondary">{t.home.addRecord}</ButtonLink>
          <ButtonLink href="/visit" variant="secondary">{t.home.prepare}</ButtonLink>
        </div>
      </header>

      {/* One tap: the card opens the Emergency summary; the button goes straight to consent + QR */}
      <div className="flex flex-col gap-1 rounded-2xl bg-primary p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <Link
          href="/visit?type=emergency"
          className="rounded-lg hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <span className="block text-2xl font-semibold">{t.home.emergency}</span>
          <span className="mt-1 block max-w-xl text-sm leading-relaxed text-white/90">{t.home.emergencySub}</span>
        </Link>
        <Link
          href="/share?type=emergency"
          className="mt-3 inline-flex min-h-11 w-fit items-center rounded-lg bg-white px-5 text-sm font-semibold text-primary active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:mt-0"
        >
          {t.summary.share}
        </Link>
      </div>

      {/* Phone: everyday actions */}
      <section aria-label={t.dash.actions} className="grid grid-cols-2 gap-3 lg:hidden">
        <Action href="/records/new" label={t.home.addRecord} icon="M12 5v14M5 12h14" />
        <Action href="/visit" label={t.home.prepare} icon="M4 6h16M4 12h16M4 18h10" />
        <Action href="/chat" label={t.home.ask} icon="M4 5h16v11H9l-5 4z" />
        <Action href="/share" label={t.summary.share} icon="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6" />
      </section>

      {data?.error && <p className="rounded-xl bg-notice p-4 text-sm text-notice-ink">{t.summary.loadError}</p>}

      {/* At a glance */}
      <section aria-label={d.overview} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon="M6 3h9l4 4v14H6z M14 3v5h5" href="/records" label={d.recordsTile} value={ready ? String(records.length) : "–"} sub={ready ? d.recordsSub(confirmed, unchecked) : undefined} />
        <Tile icon="M8 3h8v4H8z M7 7h10v14H7z M7 13h10" href="/visit" label={d.medicinesTile} value={ready ? String(s!.medicines.length) : "–"} sub={ready ? d.medicinesSub(thinners.length) : undefined} />
        <Tile icon="M12 7v6M12 17h.01M4 12a8 8 0 1 0 16 0 8 8 0 0 0-16 0" href="/visit" label={d.gapsTile} value={ready ? String(s!.gaps.length) : "–"} sub={d.gapsSub} />
        <Tile
          icon="M12 21s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.6-7 10-7 10z"
          href="/visit?type=emergency"
          label={d.allergiesTile}
          value={ready ? (s!.allergies.length ? String(s!.allergies.length) : d.allergiesNone) : "–"}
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
                  <li key={i} className="rounded-lg bg-check-soft p-3 text-sm leading-relaxed text-check">{g.message}</li>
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
                    <Stamp provider={r.provider} date={r.record_date} />
                  </div>
                </li>
              ))}
            </ol>
          </Panel>

          {/* Actions (desktop; phones have the tiles and the tab bar) */}
          <div className="hidden lg:block">
          <Panel title={d.actions}>
            <div className="grid gap-2">
              <ButtonLink href="/records/new">{t.home.addRecord}</ButtonLink>
              <ButtonLink href="/chat" variant="secondary">{t.home.ask}</ButtonLink>
              <ButtonLink href="/share" variant="secondary">{t.summary.share}</ButtonLink>
            </div>
          </Panel>
          </div>
        </div>
      </div>

      <p className="text-sm text-muted">{d.updated}. {t.common.footer}</p>
    </div>
  );
}

function Tile({ href, label, value, sub, icon }: { href: string; label: string; value: string; sub?: string; icon: string }) {
  return (
    <Link href={href} className="rounded-2xl border border-line bg-surface p-4 transition-transform hover:bg-background active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted">{label}</span>
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-background text-muted">
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={icon} /></svg>
        </span>
      </span>
      <span className="mt-2 block text-3xl font-semibold tracking-tight text-ink">{value}</span>
      {sub && <span className="mt-1 block text-xs leading-snug text-muted">{sub}</span>}
    </Link>
  );
}

function Action({ href, label, icon }: { href: string; label: string; icon: string }) {
  return (
    <Link href={href} className="flex min-h-20 flex-col justify-between gap-2 rounded-2xl border border-line bg-surface p-3.5 transition-transform active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <span aria-hidden className="grid size-9 place-items-center rounded-xl bg-primary-soft text-primary">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round"><path d={icon} /></svg>
      </span>
      <span className="text-sm font-medium leading-snug">{label}</span>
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
                {m.generic} <span className="font-mono text-sm">{m.dose}</span>
                {m.frequency && <span className="font-mono text-sm text-muted"> · {m.frequency}</span>}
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
