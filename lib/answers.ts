import type { Entry, Lang } from "./types";
import { customerBalances, inr, isoDate, monthRange, summarize } from "./money";

const SALES_WORDS = ["sale", "sales", "sold", "becha", "bikri", "అమ్మ", "बिक्री"];
const WHO_WORDS = ["who", "pending", "baaki", "baki", "owe", "owes", "outstanding", "ఎవరు", "బాకీ", "बाकी", "उधार", "कौन"];
const MONTH_WORDS = ["month", "mahina", "mahine", "నెల", "महीने", "महीना"];
const EXPENSE_WORDS = ["expense", "expenses", "kharcha", "kharch", "ఖర్చు", "खर्च"];
const TODAY_WORDS = ["today", "aaj", "ఈరోజు", "ఇవాళ", "आज"];

function has(lower: string, words: string[]): boolean {
  return words.some((w) => lower.includes(w));
}

const T = {
  owes: {
    en: (n: string, a: string) => `${n} owes you ${a}.`,
    hi: (n: string, a: string) => `${n} का ${a} बाकी है।`,
    te: (n: string, a: string) => `${n} మీకు ${a} బాకీ ఉన్నారు.`,
  },
  clear: {
    en: (n: string) => `${n} has nothing pending.`,
    hi: (n: string) => `${n} का कुछ बाकी नहीं है।`,
    te: (n: string) => `${n} కి ఏమీ బాకీ లేదు.`,
  },
  today: {
    en: (a: string, c: number) => `Today's cash sales are ${a} (${c} entries today).`,
    hi: (a: string, c: number) => `आज की नकद बिक्री ${a} है (आज ${c} एंट्री)।`,
    te: (a: string, c: number) => `ఈరోజు నగదు అమ్మకాలు ${a} (ఈరోజు ${c} ఎంట్రీలు).`,
  },
  month: {
    en: (s: string, e: string, c: string, g: string) => `This month: sales ${s}, expenses ${e}, collected ${c}, credit given ${g}.`,
    hi: (s: string, e: string, c: string, g: string) => `इस महीने: बिक्री ${s}, खर्चा ${e}, वसूली ${c}, उधार दिया ${g}।`,
    te: (s: string, e: string, c: string, g: string) => `ఈ నెల: అమ్మకాలు ${s}, ఖర్చులు ${e}, వసూలు ${c}, అప్పు ఇచ్చింది ${g}.`,
  },
  expense: {
    en: (a: string) => `Your expenses this month are ${a}.`,
    hi: (a: string) => `इस महीने आपका खर्चा ${a} है।`,
    te: (a: string) => `ఈ నెల మీ ఖర్చులు ${a}.`,
  },
  who: {
    en: (list: string, total: string) => `Pending: ${list}. Total to collect ${total}.`,
    hi: (list: string, total: string) => `बाकी: ${list}। कुल वसूलना है ${total}।`,
    te: (list: string, total: string) => `బాకీలు: ${list}. మొత్తం వసూలు చేయాలి ${total}.`,
  },
  nobody: {
    en: "Nobody owes you anything right now.",
    hi: "अभी किसी का कुछ बाकी नहीं है।",
    te: "ప్రస్తుతం ఎవరికీ బాకీ లేదు.",
  },
  unknown: {
    en: "I can only answer from your saved records. Try: “How much does Ramesh owe me?”, “Who has pending payments?” or “Today's sales?”",
    hi: "मैं सिर्फ़ आपके सेव किए रिकॉर्ड से जवाब दे सकता हूँ। पूछिए: “रमेश का कितना बाकी है?”, “किसका बाकी है?” या “आज की बिक्री?”",
    te: "నేను మీ సేవ్ చేసిన రికార్డుల నుండి మాత్రమే చెప్పగలను. ఇలా అడగండి: “రమేష్ ఎంత బాకీ?”, “ఎవరెవరు బాకీ?” లేదా “ఈరోజు అమ్మకాలు?”",
  },
};

/** Rule-based, grounded answers: computed only from saved entries. Never invents data. */
export function answerRules(question: string, entries: Entry[], lang: Lang, today: string = isoDate()): string {
  const lower = question.toLowerCase();
  const balances = customerBalances(entries);

  const named = balances.find((b) => lower.includes(b.name.toLowerCase()));
  if (named) {
    return named.owed > 0 ? T.owes[lang](named.name, inr(named.owed)) : T.clear[lang](named.name);
  }
  if (has(lower, TODAY_WORDS) && has(lower, SALES_WORDS)) {
    const s = summarize(entries, today, today);
    return T.today[lang](inr(s.sales), s.count);
  }
  if (has(lower, EXPENSE_WORDS)) {
    const [from, to] = monthRange(today);
    return T.expense[lang](inr(summarize(entries, from, to).expenses));
  }
  if (has(lower, WHO_WORDS)) {
    const owing = balances.filter((b) => b.owed > 0);
    if (!owing.length) return T.nobody[lang];
    const list = owing.slice(0, 6).map((b) => `${b.name} ${inr(b.owed)}`).join(", ");
    const total = owing.reduce((a, b) => a + b.owed, 0);
    return T.who[lang](list, inr(total));
  }
  if (has(lower, MONTH_WORDS) || has(lower, SALES_WORDS)) {
    const [from, to] = monthRange(today);
    const s = summarize(entries, from, to);
    return T.month[lang](inr(s.sales), inr(s.expenses), inr(s.collected), inr(s.creditGiven));
  }
  return T.unknown[lang];
}

export const SUGGESTIONS: Record<Lang, string[]> = {
  en: ["How much does Ramesh owe me?", "Who has pending payments?", "What are today's sales?", "How was this month?"],
  hi: ["रमेश का कितना बाकी है?", "किसका बाकी है?", "आज की बिक्री?", "इस महीने कैसा रहा?"],
  te: ["రమేష్ ఎంత బాకీ ఉన్నాడు?", "ఎవరెవరు బాకీ ఉన్నారు?", "ఈరోజు అమ్మకాలు ఎంత?", "ఈ నెల ఎలా ఉంది?"],
};
