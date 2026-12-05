"use client";

// C26: "Reported by family" on the Records screen. The caregiver writes what happened and when
// (e.g. "Fell in the bathroom this morning"). Shown on the visit page and the doctor share, labelled as the
// family's words. Never a cited fact; not used by the summary rules, gap checks or chatbot.
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { FamilyEventList } from "@/components/ui/FamilyEventList";
import MicButton from "@/components/ui/MicButton";
import { useLang } from "@/components/ui/lang";
import { addEvent, getEvents } from "@/lib/api-client";
import type { FamilyEvent } from "@/lib/types";

const todayIST = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date()); // YYYY-MM-DD

const input =
  "min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base focus-visible:outline-2 focus-visible:outline-primary";

export default function FamilyEvents() {
  const { t } = useLang();
  const e = t.events;
  const [events, setEvents] = useState<FamilyEvent[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState(todayIST);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let cancelled = false;
    getEvents()
      .then((list) => !cancelled && (setEvents(list), setLoadError(false)))
      .catch((err) => {
        console.error("[events]", err);
        if (!cancelled) setLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [reload]);

  async function save(ev: React.FormEvent) {
    ev.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setStatus("idle");
    try {
      await addEvent(date, text);
      setText("");
      setDate(todayIST());
      setOpen(false);
      setStatus("saved");
      setReload((n) => n + 1);
    } catch (err) {
      console.error("[addEvent]", err);
      setStatus("error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{e.title}</h2>
          <p className="text-sm leading-snug text-muted">{e.sub}</p>
        </div>
        {!open && (
          <Button variant="secondary" className="shrink-0" onClick={() => (setOpen(true), setStatus("idle"))}>
            + {e.add}
          </Button>
        )}
      </div>

      {open && (
        <form onSubmit={save} className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
          <label className="block">
            <span className="mb-1 block text-sm text-muted">{e.dateLabel}</span>
            <input type="date" required max={todayIST()} className={input} value={date} onChange={(x) => setDate(x.target.value)} />
          </label>
          <div>
            <label htmlFor="event-text" className="mb-1 block text-sm text-muted">{e.textLabel}</label>
            <div className="flex items-start gap-2">
              <textarea
                id="event-text"
                required
                rows={3}
                maxLength={500}
                className={`${input} py-2 leading-snug`}
                placeholder={e.placeholder}
                value={text}
                onChange={(x) => setText(x.target.value)}
              />
              <MicButton value={text} onChange={setText} maxLength={500} />
            </div>
          </div>
          {status === "error" && <p role="alert" className="text-sm text-notice-ink">{e.saveError}</p>}
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
              {t.common.cancel}
            </Button>
            <Button type="submit" disabled={busy || !text.trim()}>
              {e.save}
            </Button>
          </div>
        </form>
      )}

      {status === "saved" && (
        <p role="status" className="rounded-lg bg-ok-soft px-3 py-2 text-sm text-ok">
          {e.saved}
        </p>
      )}
      {loadError && <p className="text-sm text-muted">{e.loadError}</p>}
      {events && events.length === 0 && !open && <p className="text-sm text-muted">{e.empty}</p>}
      {events && <FamilyEventList items={events} title="" note={e.notDocument} />}
    </div>
  );
}
