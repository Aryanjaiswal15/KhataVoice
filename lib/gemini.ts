import type { Entry, Extraction, Kind, Lang } from "./types";

const DEFAULT_MODELS = "gemini-2.5-flash,gemini-2.0-flash";
const TIMEOUT_MS = 12000;

export function geminiConfigured(): boolean {
  return !!process.env.GEMINI_API_KEY;
}

function models(): string[] {
  return (process.env.GEMINI_MODELS || DEFAULT_MODELS).split(",").map((s) => s.trim()).filter(Boolean);
}

/** Try each model in turn; throw if all fail. Keys never leave the server. */
async function generateJson(system: string, prompt: string, schema: object): Promise<unknown> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error("no key");
  let lastErr: unknown = new Error("no models");
  for (const model of models()) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0, responseMimeType: "application/json", responseSchema: schema },
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`gemini ${res.status}`);
      const data = await res.json();
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (typeof text !== "string") throw new Error("empty response");
      return JSON.parse(text);
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

const EXTRACT_SYSTEM = `You turn a shopkeeper's spoken or typed note (English, Hindi, Telugu or a mix) into one ledger entry.
Rules:
- kind: "credit" = the shopkeeper gave goods/money on credit to a customer (customer owes them); "payment" = a customer paid back; "sale" = a cash sale; "expense" = the shopkeeper spent money.
- Use ONLY facts explicitly stated. If kind, customer, amount or date is not clearly stated, return null. NEVER guess or infer.
- amount is a plain number in rupees. date is YYYY-MM-DD only if stated (resolve "yesterday" from the given today), else null.
- customer is the person's name as spoken, in the script it was spoken in.
- note is a short plain summary of at most 12 words.`;

export async function extractGemini(text: string, known: string[], today: string): Promise<Extraction> {
  const schema = {
    type: "OBJECT",
    properties: {
      kind: { type: "STRING", enum: ["credit", "payment", "sale", "expense"], nullable: true },
      customer: { type: "STRING", nullable: true },
      amount: { type: "NUMBER", nullable: true },
      date: { type: "STRING", nullable: true },
      note: { type: "STRING" },
    },
    required: ["kind", "customer", "amount", "date", "note"],
  };
  const raw = (await generateJson(
    EXTRACT_SYSTEM,
    `Today is ${today}. Known customers: ${known.slice(0, 50).join(", ") || "none"}.\nNote: """${text}"""`,
    schema,
  )) as Record<string, unknown>;
  return sanitizeExtraction(raw, text);
}

export function sanitizeExtraction(raw: Record<string, unknown>, original: string): Extraction {
  const kinds: Kind[] = ["credit", "payment", "sale", "expense"];
  const kind = kinds.includes(raw.kind as Kind) ? (raw.kind as Kind) : null;
  const customer = typeof raw.customer === "string" && raw.customer.trim() ? raw.customer.trim().slice(0, 60) : null;
  const amount = typeof raw.amount === "number" && Number.isFinite(raw.amount) && raw.amount > 0 ? raw.amount : null;
  const date = typeof raw.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : null;
  const note = typeof raw.note === "string" && raw.note.trim() ? raw.note.trim().slice(0, 200) : original.trim().slice(0, 200);
  return { kind, customer, amount, date, note };
}

const ASK_SYSTEM = `You answer a shopkeeper's question about THEIR OWN ledger, in the language they asked in (English, Hindi or Telugu), in one or two short sentences with amounts in rupees (₹).
Rules:
- Use ONLY the ledger records provided. Do your sums carefully. Never invent customers, amounts or dates.
- "credit" entries increase what a customer owes; "payment" entries reduce it. "sale" and "expense" are cash sales and spending.
- If the records do not contain the answer, say you cannot find it in the records.`;

export async function askGemini(question: string, entries: Entry[], lang: Lang, today: string): Promise<string> {
  const schema = { type: "OBJECT", properties: { answer: { type: "STRING" } }, required: ["answer"] };
  const records = entries.slice(0, 400).map((e) => [e.date, e.kind, e.customer ?? "-", e.amount].join("|"));
  const raw = (await generateJson(
    ASK_SYSTEM,
    `Today is ${today}. Reply language code: ${lang}.\nRecords (date|kind|customer|amount):\n${records.join("\n")}\n\nQuestion: """${question}"""`,
    schema,
  )) as { answer?: unknown };
  if (typeof raw.answer !== "string" || !raw.answer.trim()) throw new Error("bad answer");
  return raw.answer.trim().slice(0, 600);
}
