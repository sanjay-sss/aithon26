"use client";

// Ask your records (EXTRA 6). Answers come only from confirmed records; advice questions get the fixed reply.
// Source chips: record_ids from askChat, looked up in getRecords().
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import MicButton from "@/components/ui/MicButton";
import { PageTitle } from "@/components/ui/Card";
import { fmtDate } from "@/components/ui/Cited";
import { useLang } from "@/components/ui/lang";
import { askChat, getRecords } from "@/lib/api-client";
import type { MedicalRecord } from "@/lib/types";

type Msg = { who: "me" | "bot"; text: string; ids?: string[]; failed?: boolean };

export default function ChatPage() {
  const { t, lang } = useLang();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [records, setRecords] = useState<Record<string, MedicalRecord>>({});
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    getRecords()
      .then((rs) => !cancelled && setRecords(Object.fromEntries(rs.map((r) => [r.id, r]))))
      .catch((err) => console.error("[chat records]", err)); // chips are optional; the answer still shows
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs, busy]);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || busy) return;
    setMsgs((m) => [...m, { who: "me", text }]);
    setQ("");
    setBusy(true);
    try {
      const res = await askChat(text, lang);
      setMsgs((m) => [...m, { who: "bot", text: res.answer, ids: res.record_ids }]);
    } catch (err) {
      console.error("[askChat]", err);
      setMsgs((m) => [...m, { who: "bot", text: t.chatUi.error, failed: true }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-10rem)] flex-col">
      <PageTitle>{t.chat.title}</PageTitle>

      <p className="mb-4 rounded-lg bg-notice px-3 py-2 text-sm leading-relaxed text-notice-ink">{t.chat.permanentLine}</p>

      <div role="log" aria-live="polite" className="flex flex-1 flex-col gap-3">
        {msgs.length === 0 && (
          <>
            <p className="text-sm text-muted">{t.chatUi.empty}</p>
            <div className="flex flex-wrap gap-2">
              {t.chatUi.suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => ask(s)}
                  className="min-h-11 rounded-full border border-line bg-surface px-4 text-left text-sm hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-primary"
                >
                  {s}
                </button>
              ))}
            </div>
          </>
        )}

        {msgs.map((m, i) => (
          <div
            key={i}
            className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-base leading-relaxed ${
              m.who === "me"
                ? "self-end rounded-br-sm bg-foreground text-white"
                : "self-start rounded-bl-sm border border-line bg-surface"
            }`}
          >
            <p className="whitespace-pre-wrap">{m.text}</p>
            {!!m.ids?.length && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-muted">{t.chat.sources}:</span>
                {m.ids.map((id) => {
                  const r = records[id];
                  return (
                    <Link
                      key={id}
                      href="/records"
                      className="rounded-full bg-notice px-2.5 py-1 text-xs font-medium text-notice-ink hover:underline"
                    >
                      {r ? `${r.provider} · ${fmtDate(r.record_date)}` : t.records.title}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        ))}

        {busy && (
          <div role="status" className="flex items-center gap-2 self-start rounded-2xl rounded-bl-sm border border-line bg-surface px-4 py-3 text-sm text-muted">
            <span aria-hidden className="flex gap-1">
              {[0, 150, 300].map((d) => (
                <span key={d} className="size-1.5 animate-bounce rounded-full bg-stamp motion-reduce:animate-none" style={{ animationDelay: `${d}ms` }} />
              ))}
            </span>
            {t.chatUi.thinking}
          </div>
        )}
        <div ref={end} className="scroll-mb-40" />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(q);
        }}
        className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] mt-4 flex gap-2 bg-page py-3 lg:bottom-0"
      >
        <label className="flex-1">
          <span className="sr-only">{t.chat.placeholder}</span>
          <input
            value={q}
            maxLength={1000}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.chat.placeholder}
            className="min-h-12 w-full rounded-xl border border-line bg-surface px-4 text-base focus-visible:outline-2 focus-visible:outline-primary"
          />
        </label>
        <MicButton value={q} onChange={setQ} />
        <Button disabled={busy || !q.trim()} className="min-h-12">
          {t.chat.send}
        </Button>
      </form>
    </div>
  );
}
