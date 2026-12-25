"use client";

import { useRef, useState } from "react";
import { SUGGESTIONS } from "@/lib/answers";
import { t } from "@/lib/i18n";
import { isoDate } from "@/lib/money";
import { answerRules } from "@/lib/answers";
import { listen, speak, speechSupported } from "@/lib/speech";
import type { Store } from "@/lib/store";
import { Mic, Stop } from "./Icons";

export default function AskScreen({ store }: { store: Store }) {
  const { entries, lang } = store;
  const [q, setQ] = useState("");
  const [answer, setAnswer] = useState<{ text: string; source: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [live, setLive] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const stop = useRef<(() => void) | null>(null);

  async function ask(question: string) {
    const text = question.trim();
    if (!text) return;
    setQ(text);
    setBusy(true);
    setErr(null);
    let result: { text: string; source: string };
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ mode: "ask", text, lang, entries, today: isoDate() }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const d = await res.json();
      result = { text: d.answer, source: d.source };
    } catch {
      result = { text: answerRules(text, entries, lang), source: "rules" };
    }
    setAnswer(result);
    setBusy(false);
    speak(result.text, lang);
  }

  function mic() {
    if (live) return stop.current?.();
    if (!speechSupported()) return setErr(t(lang, "micUnsupported"));
    setErr(null);
    setLive(true);
    stop.current = listen(lang, {
      onText: (s) => ask(s),
      onEnd: () => setLive(false),
      onError: (c) => c !== "no-speech" && c !== "aborted" && setErr(`${t(lang, "tryAgain")} (${c})`),
    });
  }

  return (
    <section className="screen">
      <div style={{ display: "flex", gap: 8 }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && ask(q)} placeholder={t(lang, "askPlaceholder")} aria-label={t(lang, "ask")} />
        <button className="btn" onClick={mic} aria-label={t(lang, "speakNow")}>
          {live ? <Stop width={20} height={20} /> : <Mic width={20} height={20} />}
        </button>
      </div>
      <button className="btn primary" disabled={busy || !q.trim()} onClick={() => ask(q)}>
        {busy ? "…" : t(lang, "askBtn")}
      </button>
      {err && <div className="err" role="alert">{err}</div>}

      {answer && (
        <div className="answer" role="status">
          {answer.text}
          <div className="muted" style={{ marginTop: 8 }}>
            {t(lang, "source")}: {answer.source === "gemini" ? t(lang, "gemini") : t(lang, "rules")}
          </div>
        </div>
      )}

      <h2>{t(lang, "suggestions")}</h2>
      <div className="chips">
        {SUGGESTIONS[lang].map((s) => (
          <button key={s} className="chip" onClick={() => ask(s)}>
            {s}
          </button>
        ))}
      </div>
    </section>
  );
}
