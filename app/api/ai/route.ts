import { answerRules } from "@/lib/answers";
import { askGemini, extractGemini, geminiConfigured } from "@/lib/gemini";
import { isoDate } from "@/lib/money";
import { extractRules, missingFields } from "@/lib/parser";
import type { Entry, Lang } from "@/lib/types";

export const dynamic = "force-dynamic";

const LANGS: Lang[] = ["en", "hi", "te"];

function bad(message: string) {
  return Response.json({ error: message }, { status: 400 });
}

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return bad("invalid json");
  }

  const mode = body.mode;
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 500) : "";
  const lang: Lang = LANGS.includes(body.lang as Lang) ? (body.lang as Lang) : "en";
  const today = typeof body.today === "string" && /^\d{4}-\d{2}-\d{2}$/.test(body.today) ? body.today : isoDate();
  if (!text) return bad("text is required");

  if (mode === "extract") {
    const known = Array.isArray(body.known) ? body.known.filter((k): k is string => typeof k === "string").slice(0, 100) : [];
    if (geminiConfigured()) {
      try {
        const extraction = await extractGemini(text, known, today);
        return Response.json({ source: "gemini", extraction, missing: missingFields(extraction) });
      } catch {
        /* no quota, timeout or bad output: fall through to the built-in parser */
      }
    }
    const extraction = extractRules(text, known, today);
    return Response.json({ source: "rules", extraction, missing: missingFields(extraction) });
  }

  if (mode === "ask") {
    const entries = (Array.isArray(body.entries) ? body.entries : []).slice(0, 1000) as Entry[];
    if (geminiConfigured()) {
      try {
        return Response.json({ source: "gemini", answer: await askGemini(text, entries, lang, today) });
      } catch {
        /* fall back to the grounded rule engine below */
      }
    }
    return Response.json({ source: "rules", answer: answerRules(text, entries, lang, today) });
  }

  return bad("unknown mode");
}
