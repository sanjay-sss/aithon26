// "How it works" illustrated steps, drawn as SVG. No patient details: labels are generic.

const STEPS = [
  { n: 1, color: "var(--c-primary)", title: "Photograph a record", text: "Take a photo of any paper record. AI reads it." },
  { n: 2, color: "var(--c-source)", title: "You check it", text: "Confirm each medicine, test and allergy. Nothing is used until you do." },
  { n: 3, color: "var(--c-check)", title: "Choose the visit", text: "Emergency, new specialist or follow-up. Get a one-page summary." },
  { n: 4, color: "var(--c-ok)", title: "Doctor scans a QR", text: "A read-only page opens. The link expires in 24 hours." },
] as const;

const ART = [<PhotoArt key="1" />, <CheckArt key="2" />, <VisitArt key="3" />, <QrArt key="4" />];

export default function Steps() {
  return (
    <ol className="relative grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
      {/* connector line behind the numbered circles, wide screens only */}
      <div className="absolute left-[12%] right-[12%] top-[158px] hidden h-0.5 bg-[var(--c-line)] lg:block" aria-hidden="true" />
      {STEPS.map((s, i) => (
        <li key={s.n} className="relative flex flex-col items-center gap-3 text-center">
          <div
            className="flex h-36 w-full max-w-[220px] items-center justify-center rounded-2xl border bg-white"
            style={{ borderColor: "var(--c-line)" }}
            aria-hidden="true"
          >
            {ART[i]}
          </div>
          <span
            className="relative z-10 flex h-11 w-11 items-center justify-center rounded-full border-4 bg-white text-lg font-bold"
            style={{ borderColor: s.color, color: s.color }}
          >
            {s.n}
          </span>
          <h3 className="font-[family-name:var(--font-welcome-serif)] text-lg font-semibold">{s.title}</h3>
          <p className="max-w-[220px] text-sm text-[var(--c-muted)]">{s.text}</p>
        </li>
      ))}
    </ol>
  );
}

function PhotoArt() {
  return (
    <svg viewBox="0 0 160 110" className="h-28 w-40" role="img" aria-label="">
      <rect x="18" y="22" width="56" height="72" rx="4" fill="#fff" stroke="var(--c-line)" strokeWidth="2" />
      <rect x="26" y="34" width="40" height="4" rx="2" fill="var(--c-line)" />
      <rect x="26" y="44" width="32" height="4" rx="2" fill="var(--c-line)" />
      <rect x="26" y="54" width="38" height="4" rx="2" fill="var(--c-line)" />
      <rect x="26" y="64" width="24" height="4" rx="2" fill="var(--c-line)" />
      <rect x="88" y="14" width="52" height="84" rx="9" fill="var(--c-dark)" />
      <rect x="93" y="24" width="42" height="64" rx="3" fill="var(--c-tint)" />
      <path d="M98 40v-6h6M130 34h6v6M136 74v6h-6M104 80h-6v-6" stroke="var(--c-primary)" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <circle cx="114" cy="57" r="8" fill="none" stroke="var(--c-primary)" strokeWidth="2.5" />
    </svg>
  );
}

function CheckArt() {
  const rows = [34, 56, 78];
  return (
    <svg viewBox="0 0 160 110" className="h-28 w-40" role="img" aria-label="">
      <rect x="18" y="14" width="124" height="84" rx="8" fill="#fff" stroke="var(--c-line)" strokeWidth="2" />
      {rows.map((y, i) => (
        <g key={y}>
          <rect x="28" y={y - 8} width="16" height="16" rx="4" fill={i < 2 ? "var(--c-ok)" : "var(--c-check-soft)"} stroke={i < 2 ? "var(--c-ok)" : "var(--c-check)"} strokeWidth="2" />
          {i < 2 && <path d={`M32 ${y}l4 4 7-8`} stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          <rect x="52" y={y - 7} width={i === 0 ? 56 : i === 1 ? 46 : 52} height="5" rx="2.5" fill="var(--c-ink)" opacity="0.75" />
          <rect x="52" y={y + 2} width="34" height="4" rx="2" fill="var(--c-source-soft)" stroke="var(--c-source)" strokeWidth="1" />
        </g>
      ))}
    </svg>
  );
}

function VisitArt() {
  return (
    <svg viewBox="0 0 160 110" className="h-28 w-40" role="img" aria-label="">
      <rect x="14" y="14" width="132" height="22" rx="11" fill="var(--c-check-soft)" stroke="var(--c-check)" strokeWidth="2" />
      <rect x="16" y="16" width="44" height="18" rx="9" fill="var(--c-check)" />
      <rect x="22" y="23" width="32" height="4" rx="2" fill="#fff" />
      <rect x="68" y="23" width="28" height="4" rx="2" fill="var(--c-check)" opacity="0.5" />
      <rect x="104" y="23" width="30" height="4" rx="2" fill="var(--c-check)" opacity="0.5" />
      <rect x="14" y="46" width="132" height="52" rx="8" fill="#fff" stroke="var(--c-line)" strokeWidth="2" />
      <rect x="24" y="58" width="60" height="5" rx="2.5" fill="var(--c-ink)" opacity="0.75" />
      <rect x="24" y="70" width="84" height="4" rx="2" fill="var(--c-line)" />
      <rect x="24" y="80" width="70" height="4" rx="2" fill="var(--c-line)" />
      <rect x="112" y="56" width="26" height="10" rx="5" fill="var(--c-source-soft)" stroke="var(--c-source)" strokeWidth="1.5" />
    </svg>
  );
}

function QrArt() {
  // Simple QR-like block: three finder squares and a fixed dot pattern (decorative, not a real code).
  const dots = [
    [10, 2], [12, 2], [14, 3], [9, 4], [11, 5], [13, 4], [10, 7], [12, 8], [14, 7], [3, 10], [5, 9], [7, 11],
    [10, 10], [12, 11], [14, 10], [9, 13], [11, 13], [13, 14], [5, 13], [3, 14], [7, 14],
  ];
  const s = 4;
  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={7 * s} height={7 * s} fill="var(--c-ink)" />
      <rect x={x + s} y={y + s} width={5 * s} height={5 * s} fill="#fff" />
      <rect x={x + 2 * s} y={y + 2 * s} width={3 * s} height={3 * s} fill="var(--c-ink)" />
    </g>
  );
  return (
    <svg viewBox="0 0 160 110" className="h-28 w-40" role="img" aria-label="">
      <g transform="translate(18 14)">
        <rect x="-4" y="-4" width="72" height="72" rx="6" fill="#fff" stroke="var(--c-line)" strokeWidth="2" />
        {finder(0, 0)}
        {finder(36, 0)}
        {finder(0, 36)}
        {dots.map(([cx, cy]) => (
          <rect key={`${cx}-${cy}`} x={cx * s} y={cy * s} width={s} height={s} fill="var(--c-ink)" />
        ))}
      </g>
      <g transform="translate(100 40)">
        <circle cx="22" cy="12" r="11" fill="var(--c-ok-soft)" stroke="var(--c-ok)" strokeWidth="2.5" />
        <path d="M2 56c0-14 9-22 20-22s20 8 20 22" fill="var(--c-ok)" />
        <path d="M14 40c0 8 4 12 8 12s8-4 8-12" stroke="#fff" strokeWidth="2" fill="none" />
      </g>
    </svg>
  );
}
