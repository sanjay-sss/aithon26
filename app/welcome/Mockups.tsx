// Product mockups for the marketing page, drawn in code. Generic on purpose: no patient names, records or medicines
// (the marketing page shows the product, not anyone's data). Colours follow the app: violet = source, blue = to check,
// green = confirmed, saffron = actions only.

const bar = "h-2 rounded-full bg-[var(--c-line)]";

function Stamp({ label }: { label: string }) {
  return (
    <span className="shrink-0 -rotate-[1.5deg] rounded-md border-[1.5px] border-[var(--c-source)]/80 bg-[var(--c-source-soft)] px-1.5 py-0.5 text-center text-[9px] font-semibold leading-tight text-[var(--c-source)]">
      {label}
    </span>
  );
}

function Row({ w, stamp }: { w: string; stamp: string }) {
  return (
    <div className="flex items-center justify-between gap-2 py-1.5">
      <span className={`${bar} ${w}`} />
      <Stamp label={stamp} />
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[var(--c-line)] bg-white px-3 py-2">
      <p className="text-[10px] font-semibold text-[var(--c-ink)]">{title}</p>
      {children}
    </div>
  );
}

/** Hero: a phone showing the Emergency page the doctor gets. */
export function PhoneEmergency() {
  return (
    <div className="relative mx-auto w-[17.5rem]">
      <div className="rounded-[2.4rem] border-[9px] border-[var(--c-ink)] bg-[var(--c-paper)] shadow-2xl shadow-[var(--c-primary)]/15">
        <div className="mx-auto mt-2 h-1.5 w-16 rounded-full bg-[var(--c-ink)]/80" />
        <div className="flex flex-col gap-2 px-3 pb-4 pt-3">
          <div className="flex items-center justify-between">
            <p className="text-[13px] font-semibold text-[var(--c-ink)]">For the doctor</p>
          </div>
          <div className="grid grid-cols-3 gap-0.5 rounded-lg bg-[var(--c-ivory)] p-0.5 text-center text-[9px] font-medium text-[var(--c-muted)] ring-1 ring-[var(--c-line)]">
            <span className="py-1">New</span>
            <span className="rounded-md bg-white py-1 text-[var(--c-primary)] shadow-sm">Emergency</span>
            <span className="py-1">Follow-up</span>
          </div>
          <Card title="Allergies">
            <Row w="w-24" stamp="Clinic · Tamil note" />
          </Card>
          <Card title="Blood thinners and insulin on record">
            <Row w="w-28" stamp="Neuro · 8 Oct" />
          </Card>
          <Card title="Other current medicines">
            <Row w="w-32" stamp="Diabetes · 3 Nov" />
            <Row w="w-24" stamp="Hospital · 14 Aug" />
            <Row w="w-28" stamp="Neuro · 8 Oct" />
          </Card>
          <div className="rounded-xl border border-[var(--c-check)]/25 bg-[var(--c-check-soft)] px-3 py-2 text-[10px] font-semibold text-[var(--c-check)]">
            2 things to check ›
          </div>
          <div className="rounded-xl bg-[var(--c-primary)] py-2 text-center text-[11px] font-semibold text-white">Share with doctor</div>
        </div>
      </div>
      {/* floating badges */}
      <div className="absolute -left-10 top-28 hidden rotate-[-4deg] rounded-xl border border-[var(--c-line)] bg-white px-3 py-2 text-xs shadow-lg sm:block">
        <p className="font-semibold">Every fact → its paper</p>
        <p className="text-[var(--c-muted)]">Tap to see the source</p>
      </div>
      <div className="absolute -right-8 bottom-24 hidden rotate-[3deg] rounded-xl border border-[var(--c-line)] bg-white px-3 py-2 text-xs shadow-lg sm:block">
        <p className="font-semibold">QR link</p>
        <p className="text-[var(--c-muted)]">Expires in 24 hours</p>
      </div>
    </div>
  );
}

/** For families: the "check what the AI read" card. */
export function ReviewMock() {
  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-3 rounded-3xl border border-[var(--c-line)] bg-white p-5 shadow-xl shadow-black/5">
      <div className="flex items-center gap-3 rounded-2xl border border-[var(--c-source)]/25 bg-[var(--c-source-soft)]/60 p-3">
        <div className="grid size-12 shrink-0 place-items-center rounded-lg border border-[var(--c-line)] bg-[#fffdf5] text-[10px] text-[var(--c-muted)]">photo</div>
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[var(--c-source)]">✦ Read by AI</p>
          <p className="text-sm font-medium">
            3 items found · <span className="text-[var(--c-check)]">1 needs a generic name</span>
          </p>
        </div>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-xs text-[var(--c-muted)]">Provider</p>
        <div className="flex h-9 items-center rounded-lg border border-[var(--c-line)] px-3"><span className={`${bar} w-36`} /></div>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-xs text-[var(--c-muted)]">Generic name (needs checking)</p>
        <div className="flex h-9 items-center rounded-lg border border-[var(--c-check)] bg-[var(--c-check-soft)] px-3 text-xs text-[var(--c-muted)]">Type the generic name</div>
      </div>
      <p className="rounded border-l-4 border-[var(--c-source)]/40 bg-[var(--c-source-soft)]/50 px-2 py-1.5 text-xs text-[var(--c-muted)]">
        <b className="font-semibold">From the document:</b> மருந்துச் சீட்டு — as written, in Tamil
      </p>
      <div className="rounded-xl bg-[var(--c-primary)] py-2.5 text-center text-sm font-semibold text-white">Confirm</div>
    </div>
  );
}

/** For doctors: the read-only page with one source slip open. */
export function DoctorMock() {
  return (
    <div className="mx-auto w-full max-w-sm overflow-hidden rounded-3xl border border-[var(--c-line)] bg-white shadow-xl shadow-black/5">
      <div className="flex flex-col gap-3 p-5">
        <div>
          <p className="text-xs text-[var(--c-muted)]">Emergency · Summary for the treating doctor</p>
          <span className={`${bar} mt-2 block w-40 bg-[var(--c-ink)]/70`} />
          <p className="mt-2 inline-block rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-[var(--c-line)]">Link expires: tomorrow, 2:40 PM IST</p>
        </div>
        <div className="rounded-xl border border-[var(--c-line)] p-3">
          <p className="text-xs font-semibold">Allergies</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <span className={`${bar} w-24`} />
            <Stamp label="Clinic · 25 Nov" />
          </div>
          <div className="mt-2 rounded-lg border-l-4 border-[var(--c-source)]/50 bg-[var(--c-source-soft)]/60 px-2.5 py-2 text-[11px]">
            <p className="font-semibold text-[var(--c-source)]">Clinic, Peelamedu · 25 Nov 2026</p>
            <p className="mt-0.5 text-[var(--c-muted)]">The line exactly as written on the paper, Tamil kept as Tamil.</p>
          </div>
        </div>
        <div className="rounded-xl border border-dashed border-[var(--c-line)] bg-[var(--c-ivory)] p-3">
          <p className="text-xs font-semibold">Reported by the family</p>
          <p className="text-[10px] text-[var(--c-muted)]">The family&rsquo;s own words, not from a document.</p>
          <span className={`${bar} mt-2 block w-44`} />
        </div>
        <p className="text-[10px] text-[var(--c-muted)]">Recorded facts from the documents listed. For the treating doctor to interpret.</p>
      </div>
    </div>
  );
}
