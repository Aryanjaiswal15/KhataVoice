"use client";

import { LANGS } from "./i18n";
import type { Lang } from "./types";

/* Minimal typings: the Web Speech API is not in lib.dom for every TS version. */
interface RecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

function getCtor(): (new () => RecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, new () => RecognitionLike>;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function speechSupported(): boolean {
  return getCtor() !== null;
}

/** Start listening. Returns a stop function. The microphone needs HTTPS or localhost. */
export function listen(
  lang: Lang,
  handlers: { onText: (text: string) => void; onEnd: () => void; onError: (code: string) => void },
): () => void {
  const Ctor = getCtor();
  if (!Ctor) {
    handlers.onError("unsupported");
    handlers.onEnd();
    return () => {};
  }
  const rec = new Ctor();
  rec.lang = LANGS.find((l) => l.code === lang)?.speech ?? "en-IN";
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.onresult = (e) => {
    const text = Array.from(e.results).map((r) => r[0].transcript).join(" ").trim();
    if (text) handlers.onText(text);
  };
  rec.onerror = (e) => handlers.onError(e.error);
  rec.onend = () => handlers.onEnd();
  try {
    rec.start();
  } catch {
    handlers.onError("start-failed");
    handlers.onEnd();
  }
  return () => {
    try {
      rec.stop();
    } catch {
      /* already stopped */
    }
  };
}

/** Read text aloud with the browser's built-in voice. */
export function speak(text: string, lang: Lang) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LANGS.find((l) => l.code === lang)?.speech ?? "en-IN";
  window.speechSynthesis.speak(u);
}
