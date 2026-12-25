"use client";

import { useEffect, useRef, useState } from "react";
import { KINDS, questionFor, t } from "@/lib/i18n";
import { inr, isoDate } from "@/lib/money";
import { cleanName, extractAmount, extractRules, missingFields } from "@/lib/parser";
import { listen, speak, speechSupported } from "@/lib/speech";
import type { Store } from "@/lib/store";
import type { Extraction, Field, Kind } from "@/lib/types";
import { Mic, Speaker, Stop } from "./Icons";

type Stage = "input" | "clarify" | "review";

export default function LogFlow({ store, onClose, onSaved }: { store: Store; onClose: () => void; onSaved: () => void }) {
  const { lang, entries, add } = store;
  const known = [...new Set(entries.map((e) => e.customer).filter((c): c is string => !!c))];

  const [stage, setStage] = useState<Stage>("input");
  const [text, setText] = useState("");
  const [ext, setExt] = useState<Extraction | null>(null);
  const [source, setSource] = useState<"gemini" | "rules">("rules");
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const stopRef = useRef<(() => void) | null>(null);
  const usedVoice = useRef(false);

  useEffect(() => () => stopRef.current?.(), []);

  const missing: Field[] = ext ? missingFields(ext) : [];
  const question = missing.length ? questionFor(missing[0], lang) : null;

  useEffect(() => {
    if (stage === "clarify" && question && usedVoice.current) speak(question.text, lang);
  }, [stage, question?.field, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  function startListening(onText: (s: string) => void) {
    setError(null);
    if (live) {
      stopRef.current?.();
      return;
    }
    if (!speechSupported()) {
      setError(t(lang, "micUnsupported"));
      return;
    }
    usedVoice.current = true;
    setLive(true);
    stopRef.current = listen(lang, {
      onText,
      onEnd: () => setLive(false),
      onError: (code) => {
        if (code === "unsupported") setError(t(lang, "micUnsupported"));
        else if (code !== "no-speech" && code !== "aborted") setError(`${t(lang, "tryAgain")} (${code})`);
      },
    });
  }

  async function analyze(input: string) {
    const clean = input.trim();
    if (!clean) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: "extract", text: clean, lang, known, today: isoDate() }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = await res.json();
      setExt(data.extraction as Extraction);
      setSource(data.source);
      setStage(missingFields(data.extraction).length ? "clarify" : "review");
    } catch {
      // Network down? The built-in parser runs in the browser, so the worker is never stuck.
      const local = extractRules(clean, known);
      setExt(local);
      setSource("rules");
      setStage(missingFields(local).length ? "clarify" : "review");
    } finally {
      setBusy(false);
    }
  }

  function applyAnswer(field: Field, raw: string) {
    if (!ext) return;
    setError(null);
    let next = ext;
    if (field === "kind") next = { ...ext, kind: raw as Kind };
    if (field === "customer") {
      const name = cleanName(raw, known);
      if (!name) return setError(t(lang, "tryAgain"));
      next = { ...ext, customer: name };
    }
    if (field === "amount") {
      const amt = extractAmount(raw);
      if (!amt) return setError(t(lang, "amountInvalid"));
      next = { ...ext, amount: amt };
    }
    setExt(next);
    setAnswer("");
    setStage(missingFields(next).length ? "clarify" : "review");
  }

  function save() {
    if (!ext || !ext.kind || !ext.amount || missingFields(ext).length) return;
    add({ date: ext.date ?? isoDate(), kind: ext.kind, customer: ext.customer, amount: ext.amount, note: ext.note });
    onSaved();
  }

  return (
    <div className="sheet" role="dialog" aria-modal="true" aria-label={t(lang, "speakNow")}>
      <div className="sheet-inner">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <b style={{ fontSize: 18 }}>{stage === "review" ? t(lang, "review") : t(lang, "speakNow")}</b>
          <button className="btn small ghost" onClick={onClose}>
            {t(lang, "cancel")}
          </button>
        </div>

        {stage === "input" && (
          <>
            <button className={`big-mic ${live ? "live" : ""}`} onClick={() => startListening((s) => { setText(s); analyze(s); })} aria-label={live ? t(lang, "listening") : t(lang, "speakNow")}>
              {live ? <Stop /> : <Mic />}
            </button>
            <div className="center muted">{live ? t(lang, "listening") : t(lang, "speakNow")}</div>
            <label>
              {t(lang, "orType")}
              <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={t(lang, "typeHint")} />
            </label>
            <button className="btn primary" disabled={busy || !text.trim()} onClick={() => analyze(text)}>
              {busy ? "…" : t(lang, "analyze")}
            </button>
            {error && <div className="err" role="alert">{error}</div>}
          </>
        )}

        {stage !== "input" && ext && (
          <>
            <div className="quote">“{text || ext.note}”</div>
            <div className="muted">
              {t(lang, "source")}: {source === "gemini" ? t(lang, "gemini") : t(lang, "rules")}
            </div>
          </>
        )}

        {stage === "clarify" && question && (
          <div className="card" style={{ display: "grid", gap: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
              <b>
                {t(lang, "needsInfo")}: {question.text}
              </b>
              <button className="btn small ghost" onClick={() => speak(question.text, lang)} aria-label="Read aloud">
                <Speaker width={18} height={18} />
              </button>
            </div>
            {question.options ? (
              <div className="chips">
                {question.options.map((o) => (
                  <button key={o.value} className="chip" onClick={() => applyAnswer("kind", o.value)}>
                    {o.label}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    inputMode={question.field === "amount" ? "decimal" : "text"}
                    onKeyDown={(e) => e.key === "Enter" && applyAnswer(question.field, answer)}
                    aria-label={question.text}
                  />
                  <button className="btn small" onClick={() => startListening((s) => applyAnswer(question.field, s))} aria-label={t(lang, "speakNow")}>
                    {live ? <Stop width={18} height={18} /> : <Mic width={18} height={18} />}
                  </button>
                </div>
                <button className="btn primary" onClick={() => applyAnswer(question.field, answer)} disabled={!answer.trim()}>
                  OK
                </button>
              </>
            )}
            {error && <div className="err" role="alert">{error}</div>}
          </div>
        )}

        {stage === "review" && ext && ext.kind && (
          <div className="card" style={{ display: "grid", gap: 12 }}>
            <label>
              {t(lang, "kind")}
              <select value={ext.kind} onChange={(e) => setExt({ ...ext, kind: e.target.value as Kind })}>
                {KINDS.map((k) => (
                  <option key={k} value={k}>
                    {t(lang, k)}
                  </option>
                ))}
              </select>
            </label>
            {(ext.kind === "credit" || ext.kind === "payment") && (
              <label>
                {t(lang, "customer")}
                <input value={ext.customer ?? ""} onChange={(e) => setExt({ ...ext, customer: e.target.value })} list="known-customers" />
                <datalist id="known-customers">
                  {known.map((k) => (
                    <option key={k} value={k} />
                  ))}
                </datalist>
              </label>
            )}
            <div className="grid2">
              <label>
                {t(lang, "amount")} (₹)
                <input type="number" inputMode="decimal" min="1" value={ext.amount ?? ""} onChange={(e) => setExt({ ...ext, amount: e.target.value ? Number(e.target.value) : null })} />
              </label>
              <label>
                {t(lang, "date")}
                <input type="date" value={ext.date ?? isoDate()} onChange={(e) => setExt({ ...ext, date: e.target.value })} />
              </label>
            </div>
            <label>
              {t(lang, "note")}
              <input value={ext.note} onChange={(e) => setExt({ ...ext, note: e.target.value })} />
            </label>
            <div className="quote">
              <b>{t(lang, ext.kind)}</b>
              {ext.customer ? ` · ${ext.customer}` : ""} · <b>{ext.amount ? inr(ext.amount) : "—"}</b>
            </div>
            <button className="btn primary" disabled={missingFields(ext).length > 0} onClick={save}>
              {t(lang, "confirm")}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
