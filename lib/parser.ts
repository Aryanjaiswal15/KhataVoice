import type { Extraction, Field, Kind } from "./types";
import { addDays, isoDate } from "./money";

/* ---------- number words (English, Hindi, Telugu) ---------- */

const SMALL: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  // Hindi (romanised)
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, che: 6, saat: 7,
  aath: 8, nau: 9, das: 10, bees: 20, tees: 30, chalis: 40, pachas: 50, saath: 60,
  sattar: 70, assi: 80, nabbe: 90,
  // Telugu
  ఒకటి: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఆరు: 6, ఏడు: 7, ఎనిమిది: 8, తొమ్మిది: 9,
  పది: 10, ఇరవై: 20, ముప్పై: 30, నలభై: 40, యాభై: 50,
};

const MULT: Record<string, number> = {
  hundred: 100, sau: 100, వంద: 100, వందలు: 100,
  thousand: 1000, hazaar: 1000, hazar: 1000, వెయ్యి: 1000, వేయి: 1000, వేల: 1000,
  lakh: 100000, లక్ష: 100000,
};

const SUFFIX: Record<string, number> = { k: 1000, ...MULT };

function tokens(text: string): string[] {
  return text.toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
}

/** First amount in the text: digits ("1,200", "2 hazaar", "5k") or number words ("paanch sau"). */
export function extractAmount(text: string): number | null {
  const m = text.toLowerCase().match(/(\d[\d,]*(?:\.\d+)?)\s*(k|hundred|sau|thousand|hazaar|hazar|lakh|వేల|వెయ్యి|వంద|లక్ష)?(?![\p{L}])/u);
  if (m) {
    const base = parseFloat(m[1].replace(/,/g, ""));
    if (Number.isFinite(base) && base > 0) {
      const mult = m[2] ? SUFFIX[m[2]] ?? 1 : 1;
      return base * mult;
    }
  }
  const toks = tokens(text);
  let total = 0;
  let cur = 0;
  let found = false;
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t in MULT) {
      const mult = MULT[t];
      if (mult >= 1000) {
        total += (cur || 1) * mult;
        cur = 0;
      } else {
        cur = (cur || 1) * mult;
      }
      found = true;
    } else if (t in SMALL) {
      // "do" is also an English verb: only count it before a multiplier ("do sau")
      if (t === "do" && !(toks[i + 1] in MULT)) continue;
      cur += SMALL[t];
      found = true;
    } else if (found) {
      break; // number phrase ended
    }
  }
  const v = total + cur;
  return found && v > 0 ? v : null;
}

/* ---------- intent keywords ---------- */

const EXPENSE = ["expense", "spent", "bought", "purchase", "kharcha", "kharch", "kharida", "kharid", "ఖర్చు", "కొన్నా", "खर्च", "खरीद"];
const PAYMENT = ["paid", "returned", "repaid", "received", "wapas", "vapas", "mila", "mile", "chukaya", "chuka", "jama", "settled", "తిరిగి", "చెల్లించ", "वापस", "मिला", "जमा"];
const CREDIT = ["udhaar", "udhar", "credit", "baaki", "baki", "lent", "అప్పు", "बाकी", "उधार"];
const SALE = ["sold", "sale", "sales", "sell", "becha", "bika", "bikri", "అమ్మ", "बेचा", "बिक्री"];

function hasAny(lower: string, toks: string[], words: string[]): boolean {
  return words.some((w) => (/^[a-z]+$/.test(w) ? toks.includes(w) : lower.includes(w)));
}

export function detectKind(text: string): Kind | null {
  const lower = text.toLowerCase();
  const toks = tokens(text);
  if (hasAny(lower, toks, EXPENSE)) return "expense";
  if (hasAny(lower, toks, PAYMENT)) return "payment";
  if (hasAny(lower, toks, CREDIT)) return "credit"; // "sold on credit" is credit, not a cash sale
  if (hasAny(lower, toks, SALE)) return "sale";
  return null;
}

/* ---------- customer name ---------- */

const STOP = new Set([
  "him", "her", "me", "my", "the", "a", "an", "them", "us", "you", "customer", "someone", "today",
  "yesterday", "main", "mujhe", "usne", "unko", "usko", "kal", "aaj", "humne", "maine", "bhi",
  "cash", "credit", "udhaar", "udhar", "rupees", "rs", "for", "of", "and", "on",
]);

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function validName(s: string | undefined): string | null {
  if (!s) return null;
  const n = s.trim();
  if (n.length < 2 || STOP.has(n.toLowerCase())) return null;
  return /^[a-z]/.test(n) ? cap(n) : n;
}

export function detectCustomer(text: string, known: string[] = []): string | null {
  const lower = text.toLowerCase();
  for (const k of known) {
    const kl = k.toLowerCase();
    if (/^[a-z ]+$/.test(kl)) {
      if (new RegExp(`\\b${kl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(lower)) return k;
    } else if (lower.includes(kl)) return k;
  }
  const te = text.match(/([ఀ-౿]+?)\s*(?:గారికి|గారి|కి|కు|నుండి|దగ్గర)/u);
  const hi = text.match(/([ऀ-ॿ]+)\s+(?:को|से|ने)/u);
  const roman1 = text.match(/\b([A-Za-z]+)\s+(?:ko|se|ne)\b/i);
  const roman2 = text.match(/\b(?:to|from)\s+([A-Za-z]+)/i);
  return validName(te?.[1]) ?? validName(hi?.[1]) ?? validName(roman1?.[1]) ?? validName(roman2?.[1]);
}

/** Reduce a short spoken/typed answer such as "it's for Ramesh" to a name. */
export function cleanName(answer: string, known: string[] = []): string | null {
  const k = detectCustomer(answer, known);
  if (k) return k;
  const words = answer.trim().split(/\s+/).filter((w) => !STOP.has(w.toLowerCase()) && !/^(its|it's|is|for|name)$/i.test(w));
  const last = words.join(" ");
  return last.length >= 2 && last.length <= 40 ? (/^[a-z]/.test(last) ? cap(last) : last) : null;
}

/* ---------- date ---------- */

export function detectDate(text: string, today: string = isoDate()): string | null {
  const lower = text.toLowerCase();
  const toks = tokens(text);
  if (hasAny(lower, toks, ["yesterday", "kal", "నిన్న", "कल"])) return addDays(today, -1);
  if (hasAny(lower, toks, ["today", "aaj", "ఈరోజు", "ఇవాళ", "आज"])) return today;
  return null;
}

/* ---------- full extraction ---------- */

export function extractRules(text: string, known: string[] = [], today: string = isoDate()): Extraction {
  return {
    kind: detectKind(text),
    customer: detectCustomer(text, known),
    amount: extractAmount(text),
    date: detectDate(text, today),
    note: text.trim().slice(0, 200),
  };
}

/** Which required facts are still unknown. Order = order we ask in. */
export function missingFields(e: Extraction): Field[] {
  const out: Field[] = [];
  if (!e.kind) out.push("kind");
  if ((e.kind === "credit" || e.kind === "payment") && !e.customer) out.push("customer");
  if (e.amount == null || e.amount <= 0) out.push("amount");
  return out;
}
