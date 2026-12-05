"use client";

// ✨ "About this medicine": a button next to a medicine that opens a bottom sheet with
// what it is (fixed reference text), how to take it (decoded codes from his records) and its history in the records.
// All text comes from getMedicineInfo (code, no AI). We add no wording of our own: no advice.
import { useRef, useState } from "react";
import { getMedicineInfo } from "@/lib/api-client";
import type { MedicineInfo } from "@/lib/medicine";
import { fmtDate } from "./Cited";
import { useLang } from "./lang";
import { Sparkle } from "./Sparkle";

type State = { s: "idle" } | { s: "loading" } | { s: "error" } | { s: "ready"; info: MedicineInfo };

export default function MedicineInfoButton({ generic }: { generic: string }) {
  const { t, lang } = useLang();
  const m = t.medInfo;
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<State>({ s: "idle" });

  async function load() {
    setState({ s: "loading" });
    try {
      setState({ s: "ready", info: await getMedicineInfo(generic, lang) });
    } catch (err) {
      console.error("[medicineInfo]", err);
      setState({ s: "error" });
    }
  }

  function open() {
    dialog.current?.showModal();
    load(); // always fresh: it is fast and also follows the language switch
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={m.button(generic)}
        className="grid size-11 shrink-0 place-items-center rounded-full text-stamp active:scale-90 hover:bg-notice focus-visible:outline-2 focus-visible:outline-primary"
      >
        <Sparkle className="size-5" />
      </button>

      <dialog
        ref={dialog}
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="m-0 mt-auto max-h-[88vh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-surface p-0 backdrop:bg-black/50 sm:m-auto sm:max-w-lg sm:rounded-2xl"
      >
        <div className="sticky top-0 flex items-center justify-between gap-3 border-b border-line bg-surface px-4 py-2">
          <h2 className="flex items-center gap-1.5 font-semibold">
            <span className="text-stamp"><Sparkle className="size-4" /></span>
            {m.title}
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label={m.close}
            className="grid size-11 place-items-center rounded-full text-xl text-muted hover:bg-background focus-visible:outline-2 focus-visible:outline-primary"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-4 p-4 pb-6">
          {state.s === "loading" && <p className="text-sm text-muted">{m.loading}</p>}
          {state.s === "error" && (
            <div>
              <p className="rounded-lg bg-notice px-3 py-2 text-sm text-notice-ink">{m.error}</p>
              <button type="button" onClick={load} className="mt-2 min-h-11 text-sm font-medium text-primary underline underline-offset-4">
                {m.retry}
              </button>
            </div>
          )}
          {state.s === "ready" && <Body info={state.info} />}
        </div>
      </dialog>
    </>
  );
}

function Body({ info }: { info: MedicineInfo }) {
  const { t } = useLang();
  const m = t.medInfo;
  const how = info.current?.how_to_take
    ? [info.current.dose, info.current.how_to_take].filter(Boolean).join(" · ")
    : null;
  return (
    <>
      <p className="text-lg font-semibold">{info.generic}</p>

      {info.about && (
        <section>
          <h3 className="text-sm font-semibold text-muted">{m.what}</h3>
          <p className="mt-1 leading-relaxed">{info.about.text}</p>
          <p className="mt-1 text-xs text-muted">{info.about.source}</p>
        </section>
      )}

      {how && (
        <section>
          <h3 className="text-sm font-semibold text-muted">{m.how}</h3>
          <p className="mt-1 tabular-nums">{how}</p>
        </section>
      )}

      {info.attention && <p className="rounded-lg bg-check-soft p-3 text-sm text-check">{info.attention.message}</p>}

      <section>
        <h3 className="text-sm font-semibold text-muted">{m.history}</h3>
        {info.history.length === 0 ? (
          <p className="mt-1 text-sm text-muted">{m.none}</p>
        ) : (
          <ol className="mt-2 flex flex-col gap-3 border-l-2 border-line pl-4">
            {info.history.map((h, i) => (
              <li key={`${h.record_id}-${i}`} className="relative">
                <span aria-hidden className="absolute -left-[21px] top-1.5 size-2.5 rounded-full bg-stamp" />
                <p className="text-sm text-muted">
                  {fmtDate(h.record_date)} · {h.provider} · {h.type_label}
                </p>
                <p className="font-semibold">{h.change}</p>
                {h.source_text && (
                  <p className="mt-0.5 whitespace-pre-wrap border-l-4 border-stamp/40 bg-notice/50 px-2 py-1 text-xs text-muted">{h.source_text}</p>
                )}
              </li>
            ))}
          </ol>
        )}
      </section>

      <p className="text-xs leading-relaxed text-muted">{info.disclaimer}</p>
    </>
  );
}
