"use client";

// Clickable mockup of the whole app on mock data. Not wired to any API.
// Walk the demo: Records → Add record → Visit (switch to Emergency) → Share → Doctor view → Ask.
import { useEffect, useState } from "react";
import { useLang } from "@/components/ui/lang";
import { fmtDate } from "@/components/ui/Cited";
import { languages } from "@/lib/strings";
import { MOCK_RECORDS, MOCK_SUMMARY } from "@/lib/mock";
import { CAREGIVER, PATIENT } from "@/lib/patient";
import { NOT_IN_RECORDS_REPLY, NO_ADVICE_REPLY } from "@/lib/prompts";
import type { Source, Summary, SummaryMedicine, VisitType } from "@/lib/types";

type Screen = "home" | "records" | "add" | "visit" | "consent" | "share" | "chat" | "doctor";
type Added = "none" | "unchecked" | "confirmed";

const RAIL: { id: Screen; label: string }[] = [
  { id: "home", label: "1. Home (one-tap Emergency)" },
  { id: "records", label: "2. Records" },
  { id: "add", label: "3. Add a record (photo → review)" },
  { id: "visit", label: "4. Visit summary" },
  { id: "consent", label: "5. Consent before sharing" },
  { id: "share", label: "6. QR and link" },
  { id: "doctor", label: "7. Doctor view (English)" },
  { id: "chat", label: "8. Ask your records" },
];

export default function Mockup() {
  const { t, lang, setLang } = useLang();
  const [screen, setScreen] = useState<Screen>("home");
  const [added, setAdded] = useState<Added>("none");
  const [generic, setGeneric] = useState("");
  const [visit, setVisit] = useState<VisitType>("new_specialist");
  const [toast, setToast] = useState("");
  const [note, setNote] = useState("");
  const [emergencyMode, setEmergencyMode] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(id);
  }, [toast]);

  const summary = derive(added, generic, visit);
  const tab = screen === "add" ? "records" : screen === "consent" || screen === "share" ? "visit" : screen;
  const go = (s: Screen) => setScreen(s);

  return (
    <div className="mk-shell">
      <aside className="mk-rail">
        <h1>Ramesh&rsquo;s Records: app mockup</h1>
        <p>Click through the demo story on synthetic data. Confirming the Tamil record changes the Emergency view.</p>
        {RAIL.map((r) => (
          <button key={r.id} aria-current={screen === r.id} onClick={() => go(r.id)}>
            {r.label}
          </button>
        ))}
        <p style={{ marginTop: 20 }}>
          <button className="mk-btn mk-btn--ghost" onClick={() => { setAdded("none"); setGeneric(""); setNote(""); setEmergencyMode(false); setVisit("new_specialist"); go("home"); }}>
            Reset demo
          </button>
        </p>
      </aside>

      <div className="mk-phone">
        {screen !== "doctor" && (
          <div className="mk-top">
            <span className="mk-brand">
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.appName}</span>
              <span className="mk-tag">{t.landing.synthetic}</span>
            </span>
            <div className="mk-lang" role="group" aria-label={t.lang.label}>
              {(["en", "ta"] as const).map((c) => (
                <button key={c} aria-pressed={lang === c} onClick={() => setLang(c)}>
                  {languages[c].lang[c]}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mk-scroll">
          {screen === "home" && (
            <Home
              onEmergency={() => { setVisit("emergency"); setEmergencyMode(true); go("visit"); }}
              onPrepare={() => { setEmergencyMode(false); setVisit("new_specialist"); go("visit"); }}
              onAdd={() => go("add")}
              onAsk={() => go("chat")}
            />
          )}
          {screen === "records" && <Records added={added} note={note} onAdd={() => go("add")} />}
          {screen === "add" && (
            <AddRecord
              onRead={() => setAdded("unchecked")}
              generic={generic}
              setGeneric={setGeneric}
              note={note}
              setNote={setNote}
              onConfirm={() => {
                setAdded("confirmed");
                setToast(t.add.saved);
                go("records");
              }}
            />
          )}
          {screen === "visit" && (
            <Visit
              summary={summary}
              visit={visit}
              setVisit={setVisit}
              emergencyMode={emergencyMode}
              onChangeVisit={() => setEmergencyMode(false)}
              onShare={() => go("consent")}
            />
          )}
          {screen === "consent" && <Consent visit={visit} onShare={() => go("share")} onCancel={() => go("visit")} />}
          {screen === "share" && <Share visit={visit} onDoctor={() => go("doctor")} onBack={() => go("visit")} />}
          {screen === "doctor" && <Doctor summary={summary} onBack={() => go("share")} />}
          {screen === "chat" && <Chat added={added} />}
        </div>

        {toast && <div className="mk-toast" role="status">{toast}</div>}

        {screen !== "doctor" && (
          <nav className="mk-tabs" aria-label="Main">
            {([
              ["records", t.nav.records, "M6 3h9l4 4v14H6z M14 3v5h5"],
              ["visit", t.nav.summary, "M4 6h16M4 12h16M4 18h10"],
              ["chat", t.nav.chat, "M4 5h16v11H9l-5 4z"],
            ] as const).map(([id, label, d]) => (
              <button key={id} aria-current={tab === id} onClick={() => go(id)}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden>
                  <path d={d} />
                </svg>
                {label}
              </button>
            ))}
          </nav>
        )}
      </div>
    </div>
  );
}

/* ---------------- derived summary (what buildSummary will do) ---------------- */

function derive(added: Added, generic: string, visit: VisitType): Summary {
  const r6 = MOCK_RECORDS[5];
  const src = (source_text: string): Source => ({ record_id: r6.id, provider: r6.provider, record_date: r6.record_date, source_text });
  let s: Summary = { ...MOCK_SUMMARY, visit_type: visit };
  if (added === "confirmed") {
    const ascoril = { name: "Ascoril", dose: "10 ml", frequency: "1-1-1", ...src("இருமல் மருந்து (Syp. Ascoril) 10 ml — மூன்று வேளை (1-1-1)") };
    s = {
      ...s,
      allergies: [{ name: "Penicillin (rash)", ...src("பென்சிலின் ஒவ்வாமை (Penicillin allergy — rash)") }],
      gaps: s.gaps.filter((g) => g.kind !== "no_allergy_recorded"),
      not_yet_checked: [],
      medicines: generic.trim() ? [...s.medicines, { ...ascoril, generic: generic.trim(), high_attention: false }] : s.medicines,
      needs_checking: generic.trim() ? [] : [ascoril],
    };
  }
  return s;
}

/* ---------------- building blocks ---------------- */

function label(type: string) {
  const t = type.replace(/_/g, " ");
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function short(provider: string) {
  return provider.replace(/,.*$/, "").split(" ").slice(0, 2).join(" ");
}

function Stamp({ s }: { s: Pick<Source, "provider" | "record_date"> }) {
  return (
    <span className="mk-stamp">
      <b>{short(s.provider)}</b>
      <span className="mk-mono">{s.record_date ? fmtDate(s.record_date).replace(/ 20\d\d$/, "") : "no date"}</span>
    </span>
  );
}

/** One fact. Tap the stamp row to see the source slip. */
function Fact({ title, sub, src, mono }: { title: string; sub?: string; src: Source; mono?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mk-fact">
      <button aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="what">
          <b>{title}</b>
          {mono && <em className="mk-mono">{mono}</em>}
          {sub && <i>{sub}</i>}
        </span>
        <Stamp s={src} />
      </button>
      {open && (
        <div className="mk-slip">
          {src.source_text}
          <small>
            {src.provider} · {fmtDate(src.record_date)}
          </small>
        </div>
      )}
    </div>
  );
}

function Sec({ title, children, first }: { title: string; children: React.ReactNode; first?: boolean }) {
  return (
    <section className={`mk-sec ${first ? "mk-sec--first" : ""}`}>
      <h3>{title}</h3>
      {children}
    </section>
  );
}

/* ---------------- screens ---------------- */

function Home({ onEmergency, onPrepare, onAdd, onAsk }: { onEmergency: () => void; onPrepare: () => void; onAdd: () => void; onAsk: () => void }) {
  const { t } = useLang();
  const l = t.landing;
  const h = t.home;
  return (
    <div className="mk-stack">
      <div style={{ marginTop: 4 }}>
        <p className="small" style={{ margin: 0 }}>{l.caregiver}: {CAREGIVER.name}</p>
        <h2 style={{ fontSize: 26 }}>{PATIENT.name}, {PATIENT.age}</h2>
        <p className="small" style={{ margin: "2px 0 0" }}>{l.bloodGroup} {PATIENT.blood_group} · {l.emergencyContact}: {PATIENT.emergency_contact.phone}</p>
      </div>
      <button className="mk-emergency" onClick={onEmergency}>
        <b>{h.emergency}</b>
        <span>{h.emergencySub}</span>
      </button>
      <div className="mk-tiles">
        <button className="mk-tile" onClick={onPrepare}><b>{h.prepare}</b><span>{h.prepareSub}</span></button>
        <button className="mk-tile" onClick={onAdd}><b>{h.addRecord}</b></button>
        <button className="mk-tile" onClick={onAsk}><b>{h.ask}</b></button>
      </div>
      <p className="small" style={{ marginTop: 4 }}>{l.hook}</p>
      <div className="mk-notice">{l.demoNotice}</div>
    </div>
  );
}

function Records({ added, note, onAdd }: { added: Added; note: string; onAdd: () => void }) {
  const { t } = useLang();
  const list = MOCK_RECORDS.slice(0, 5).concat(added !== "none" ? [MOCK_RECORDS[5]] : []).reverse();
  return (
    <div className="mk-stack">
      <div>
        <h2>{t.records.title}</h2>
        <p className="sub">{t.records.count(list.length, new Set(list.map((r) => r.provider)).size)}</p>
      </div>
      <button className="mk-btn" onClick={onAdd}>{t.records.add}</button>
      {list.map((r) => {
        const isNew = r.id === MOCK_RECORDS[5].id;
        const ok = r.status === "confirmed" || (isNew && added === "confirmed");
        return (
          <div className="mk-card" key={r.id} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            <Stamp s={r} />
            <div style={{ flex: 1 }}>
              <h3>{label(r.type)}</h3>
              <p className="small" style={{ margin: "2px 0 8px" }}>{r.provider}</p>
              <span className={`mk-badge ${ok ? "mk-badge--ok" : "mk-badge--wait"}`}>{ok ? t.records.confirmed : t.records.aiRead}</span>
              {isNew && note.trim() && <p className="small" style={{ margin: "8px 0 0" }}>{t.records.addedBy(CAREGIVER.name.split(" ")[0])}: {note.trim()}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AddRecord({ onRead, onConfirm, generic, setGeneric, note, setNote }: { onRead: () => void; onConfirm: () => void; generic: string; setGeneric: (v: string) => void; note: string; setNote: (v: string) => void }) {
  const { t } = useLang();
  const a = t.add;
  const [step, setStep] = useState<"pick" | "reading" | "review">("pick");
  useEffect(() => {
    if (step !== "reading") return;
    const id = setTimeout(() => { setStep("review"); onRead(); }, 1600);
    return () => clearTimeout(id);
  }, [step, onRead]);

  if (step === "pick")
    return (
      <div className="mk-stack">
        <h2>{a.pickTitle}</h2>
        <div className="mk-notice">{t.records.aiNotice}</div>
        <label className="mk-field" style={{ margin: 0 }}>
          <span>{t.records.noteLabel}</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t.records.notePlaceholder} />
          <span className="small" style={{ marginTop: 4 }}>{t.records.noteHelp}</span>
        </label>
        <button className="mk-drop" onClick={() => setStep("reading")}>
          <span>
            <b style={{ display: "block", fontSize: 17 }}>{a.takePhoto}</b>
          </span>
        </button>
      </div>
    );

  if (step === "reading")
    return (
      <div style={{ textAlign: "center", paddingTop: 80 }}>
        <div className="mk-pulse" />
        <h3>{a.reading}</h3>
        <p className="sub">{a.readingSub}</p>
      </div>
    );

  const r = MOCK_RECORDS[5];
  return (
    <div className="mk-stack">
      <div>
        <h2>{a.reviewTitle}</h2>
        <p className="sub">{a.reviewSub}</p>
      </div>
      <div className="mk-card">
        <label className="mk-field"><span>{a.provider}</span><input defaultValue={r.provider} /></label>
        <label className="mk-field"><span>{a.date}</span><input defaultValue={r.record_date ?? ""} /></label>
        <label className="mk-field"><span>{a.type}</span><select defaultValue={r.type}><option value="prescription">Prescription</option><option>Lab report</option><option>Discharge summary</option><option>Pharmacy bill</option></select></label>
      </div>
      <Sec title={a.medicines}>
        <div style={{ padding: "0 14px 14px" }}>
          <b>Ascoril <span className="mk-mono">10 ml · 1-1-1</span></b>
          <label className="mk-field" style={{ marginTop: 8 }}>
            <span>{a.genericLabel}</span>
            <input className={generic.trim() ? "" : "need"} value={generic} onChange={(e) => setGeneric(e.target.value)} placeholder={a.genericPlaceholder} />
          </label>
        </div>
      </Sec>
      <Sec title={a.allergies}>
        <Fact title="Penicillin (rash)" src={{ record_id: r.id, provider: r.provider, record_date: r.record_date, source_text: "பென்சிலின் ஒவ்வாமை (Penicillin allergy — rash)" }} />
      </Sec>
      <button className="mk-btn" onClick={onConfirm}>{t.common.confirm}</button>
    </div>
  );
}

/**
 * The summary. Three modes:
 *  - doctor / emergency: fully expanded, spec order (C16: "Other current medicines" skips blood thinners)
 *  - calm (caregiver, new specialist / follow-up): C15, one "things to check" chip, folded groups
 */
function SummaryBody({ s, lang, doctor }: { s: Summary; lang: "en" | "ta"; doctor?: boolean }) {
  const x = languages[lang].summary;
  const emergency = s.visit_type === "emergency";
  const calm = !doctor && !emergency;
  const thinners = s.medicines.filter((m) => m.high_attention);
  const others = s.medicines.filter((m) => !m.high_attention);
  const medRow = (m: SummaryMedicine, i: number) => (
    <Fact key={i} title={m.generic} mono={`${m.dose} · ${m.frequency}`} sub={m.name.toLowerCase() !== m.generic.toLowerCase() ? `As written: ${m.name}` : undefined} src={m} />
  );
  const gapList = s.gaps.map((g, i) => (
    <div className="mk-gap" key={i}>
      {g.message}
      {g.kind === "dose_mismatch" && (
        <div className="mk-sec">
          <Fact title={g.prescribed.generic} mono={g.prescribed.dose} src={g.prescribed} />
          <Fact title={g.later.name} mono={g.later.dose} src={g.later} />
        </div>
      )}
      {g.kind === "missing_follow_up_test" && <div className="mk-sec"><Fact title={g.follow_up.text} src={g.follow_up} /></div>}
    </div>
  ));
  const gaps =
    s.gaps.length > 0 &&
    (calm ? (
      <details className="mk-fold mk-fold--gap" key="gaps">
        <summary>{x.thingsToCheck(s.gaps.length)}</summary>
        <div style={{ paddingTop: 4 }}>{gapList}</div>
      </details>
    ) : (
      <Sec title={x.gaps} key="gaps">{gapList}</Sec>
    ));
  const allergyFacts = s.allergies.length ? s.allergies.map((a, i) => <Fact key={i} title={a.name} src={a} />) : <p className="small" style={{ padding: "0 14px 14px", margin: 0 }}>{x.noAllergyRecorded}</p>;
  const allergies = <Sec title={x.allergies} key="al" first={emergency}>{allergyFacts}</Sec>;
  const conditions = <Sec title={x.conditions} key="co">{s.conditions.map((c, i) => <Fact key={i} title={c.name} src={c} />)}</Sec>;
  const tests = <Sec title={x.keyTests} key="te">{s.key_tests.map((k, i) => <Fact key={i} title={k.name} mono={`${k.value} ${k.unit}`} src={k} />)}</Sec>;
  const follow = <Sec title={x.followUps} key="fu">{s.follow_ups.map((f, i) => <Fact key={i} title={f.text} src={f} />)}</Sec>;
  const needs = s.needs_checking.length > 0 && (
    <Sec title={x.needsChecking} key="nc">
      {s.needs_checking.map((m, i) => <Fact key={i} title={m.name} mono={m.dose} sub="Generic name not confirmed" src={m} />)}
    </Sec>
  );
  const discharge = s.last_discharge && <Sec title={x.lastDischarge} key="di"><Fact title="Discharge summary" src={s.last_discharge} /></Sec>;
  const contact = (
    <Sec title={x.emergencyContact} key="ec">
      <p style={{ padding: "0 14px 14px", margin: 0 }}>{PATIENT.emergency_contact.name} <span className="mk-mono">{PATIENT.emergency_contact.phone}</span></p>
    </Sec>
  );

  let order: React.ReactNode[];
  if (emergency) {
    order = [
      allergies,
      thinners.length > 0 && <Sec title={x.bloodThinners} key="th">{thinners.map(medRow)}</Sec>,
      others.length > 0 && <Sec title={thinners.length > 0 ? x.otherMedicines : x.medicines} key="me">{others.map(medRow)}</Sec>,
      needs, conditions, discharge, tests, contact, gaps,
    ];
  } else if (calm) {
    order = [
      gaps,
      <Sec title={x.medicines} key="me">{s.medicines.map(medRow)}</Sec>,
      needs,
      <details className="mk-fold" key="ca"><summary>{x.conditionsAllergies}</summary>{conditions}{allergies}</details>,
      <details className="mk-fold" key="tf"><summary>{x.testsFollowUps}</summary>{tests}{follow}</details>,
    ];
  } else {
    order = [gaps, <Sec title={x.medicines} key="me">{s.medicines.map(medRow)}</Sec>, needs, conditions, allergies, tests, follow];
  }
  return (
    <div className="mk-stack">
      {order}
      {s.not_yet_checked.length > 0 && (
        <div className="mk-notice">
          <b>{x.notYetChecked}:</b> {s.not_yet_checked.map((n) => `${n.provider} (${fmtDate(n.record_date)})`).join(", ")}. {doctor ? "Not included." : x.notYetCheckedHint}
        </div>
      )}
      <p className="small">{languages[lang].common.footer}</p>
    </div>
  );
}

function Visit({ summary, visit, setVisit, emergencyMode, onChangeVisit, onShare }: { summary: Summary; visit: VisitType; setVisit: (v: VisitType) => void; emergencyMode: boolean; onChangeVisit: () => void; onShare: () => void }) {
  const { t, lang } = useLang();
  return (
    <div>
      <h2>{emergencyMode ? t.summary.emergencySummary : t.summary.title}</h2>
      {emergencyMode ? (
        <button className="mk-link" onClick={onChangeVisit}>{t.summary.changeVisit}</button>
      ) : (
        <>
          <p className="sub">{t.summary.chooseVisit}</p>
          <div className="mk-seg" role="group" aria-label={t.summary.chooseVisit}>
            {(["new_specialist", "emergency", "follow_up"] as const).map((v) => (
              <button key={v} aria-pressed={visit === v} onClick={() => setVisit(v)}>{t.visitTypes[v]}</button>
            ))}
          </div>
        </>
      )}
      <SummaryBody s={summary} lang={lang} />
      <button className="mk-btn" style={{ marginTop: 16 }} onClick={onShare}>{t.summary.share}</button>
    </div>
  );
}

/** C1/C2: consent before any share is created. */
function Consent({ visit, onShare, onCancel }: { visit: VisitType; onShare: () => void; onCancel: () => void }) {
  const { t } = useLang();
  return (
    <div className="mk-stack" style={{ paddingTop: 24 }}>
      <h2>{t.consent.title}</h2>
      <p style={{ fontSize: 16, lineHeight: 1.55, margin: 0 }}>{t.consent.body(t.visitTypes[visit])}</p>
      <button className="mk-btn" onClick={onShare}>{t.consent.share}</button>
      <button className="mk-btn mk-btn--ghost" onClick={onCancel}>{t.consent.cancel}</button>
    </div>
  );
}

function Share({ visit, onDoctor, onBack }: { visit: VisitType; onDoctor: () => void; onBack: () => void }) {
  const { t } = useLang();
  return (
    <div className="mk-stack" style={{ textAlign: "center" }}>
      <div style={{ textAlign: "left" }}>
        <h2>{t.share.title}</h2>
        <p className="sub">{t.visitTypes[visit]} · {t.share.expires}</p>
      </div>
      <div className="mk-card">
        <QR />
        <p className="small" style={{ marginTop: 10 }}>{t.share.scan}</p>
        <p className="mk-mono small" style={{ wordBreak: "break-all" }}>aithon26.vercel.app/d/k7Qm2xPa</p>
      </div>
      <button className="mk-btn mk-btn--ghost">{t.share.copy}</button>
      <button className="mk-btn" onClick={onDoctor}>{t.share.openAsDoctor}</button>
      <button className="mk-btn mk-btn--ghost" onClick={onBack}>{t.common.back}</button>
    </div>
  );
}

function QR() {
  // Decorative: a deterministic pattern with three finder squares. Not a scannable code.
  const n = 25;
  let seed = 7;
  const bit = () => ((seed = (seed * 48271) % 2147483647) % 100) < 48;
  const cells: React.ReactElement[] = [];
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x > n - 8 && y < 7) || (x < 7 && y > n - 8);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      let on = bit();
      if (finder(x, y)) {
        const lx = x < 7 ? x : x - (n - 7);
        const ly = y < 7 ? y : y - (n - 7);
        on = lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4);
      }
      if (on) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
    }
  return (
    <svg className="mk-qr" viewBox={`0 0 ${n} ${n}`} fill="#1b2440" shapeRendering="crispEdges" role="img" aria-label="QR code (mockup)">
      {cells}
    </svg>
  );
}

function Doctor({ summary, onBack }: { summary: Summary; onBack: () => void }) {
  const [now] = useState(() => Date.now());
  const exp = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(new Date(now + 864e5)).replace(/\b(am|pm)\b/, (m) => m.toUpperCase());
  return (
    <>
      <div className="mk-banner">{languages.en.common.syntheticBanner}</div>
      <div style={{ padding: "16px 0 0" }}>
        <p className="small">{languages.en.visitTypes[summary.visit_type]} · Summary for the treating doctor</p>
        <h2>{PATIENT.name}, {PATIENT.age}</h2>
        <p className="small mk-mono" style={{ margin: "4px 0 14px" }}>Link expires: {exp} IST</p>
        <SummaryBody s={summary} lang="en" doctor />
        <button className="mk-btn mk-btn--ghost" style={{ marginTop: 16 }} onClick={onBack}>Back to caregiver view</button>
      </div>
    </>
  );
}

function Chat({ added }: { added: Added }) {
  const { t, lang } = useLang();
  type Msg = { who: "me" | "bot"; text: string; src?: Source[] };
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const m = MOCK_SUMMARY.medicines;
  const ask = (text: string) => {
    const lower = text.toLowerCase();
    let a: Msg;
    if (/stop|start|change|நிறுத்த|மாற்ற|தொடங்க/.test(lower)) a = { who: "bot", text: NO_ADVICE_REPLY[lang] };
    else if (/allerg|ஒவ்வாமை/.test(lower))
      a = added === "confirmed"
        ? { who: "bot", text: lang === "ta" ? "பென்சிலின் ஒவ்வாமை (தடிப்பு)." : "Penicillin (rash).", src: [{ record_id: "6", provider: MOCK_RECORDS[5].provider, record_date: MOCK_RECORDS[5].record_date, source_text: "" }] }
        : { who: "bot", text: languages[lang].summary.noAllergyRecorded };
    else if (/tablet|medicine|மாத்திரை|மருந்து/.test(lower))
      a = { who: "bot", text: (lang === "ta" ? "தற்போதைய மருந்துகள்: " : "Current medicines: ") + m.map((x) => `${x.generic} ${x.dose}`).join(", "), src: m.slice(0, 3) };
    else a = { who: "bot", text: NOT_IN_RECORDS_REPLY[lang] };
    setMsgs((p) => [...p, { who: "me", text }, a]);
    setQ("");
  };
  const chips = lang === "ta" ? ["அப்பா என்ன மாத்திரை சாப்பிடுகிறார்?", "ஒவ்வாமை ஏதேனும் உள்ளதா?", "ஸ்டேடினை நிறுத்தலாமா?"] : ["What tablets does Appa take?", "Any allergies?", "Should he stop the statin?"];
  return (
    <div className="mk-stack" style={{ minHeight: "100%" }}>
      <h2>{t.chat.title}</h2>
      <div className="mk-notice">{t.chat.permanentLine}</div>
      <div className="mk-stack">
        {msgs.map((x, i) => (
          <div key={i} className={`mk-bubble mk-bubble--${x.who}`}>
            {x.text}
            {x.src && <div>{x.src.map((s, j) => <Stamp key={j} s={s} />)}</div>}
          </div>
        ))}
      </div>
      <div className="mk-chips">{chips.map((c) => <button key={c} onClick={() => ask(c)}>{c}</button>)}</div>
      <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) ask(q.trim()); }} style={{ display: "flex", gap: 8 }}>
        <label className="mk-field" style={{ flex: 1, margin: 0 }}>
          <span className="sr-only" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>{t.chat.placeholder}</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.chat.placeholder} />
        </label>
        <button className="mk-btn" style={{ width: "auto" }}>{t.chat.send}</button>
      </form>
    </div>
  );
}
