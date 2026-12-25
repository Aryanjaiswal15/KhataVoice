export type Lang = "en" | "hi" | "te";

export type Kind = "credit" | "payment" | "sale" | "expense";

export type Field = "kind" | "customer" | "amount";

export interface Entry {
  id: string;
  /** ISO date, YYYY-MM-DD */
  date: string;
  kind: Kind;
  /** Customer name. Required for credit/payment, optional otherwise. */
  customer: string | null;
  amount: number;
  note: string;
  createdAt: string;
}

/** What the AI (or the rule-based parser) understood. Unknown = null. Never guessed. */
export interface Extraction {
  kind: Kind | null;
  customer: string | null;
  amount: number | null;
  /** ISO date, or null when the speaker did not say (UI shows today, editable) */
  date: string | null;
  note: string;
}

export interface Question {
  field: Field;
  text: string;
  options?: { value: string; label: string }[];
}

export interface Answer {
  text: string;
}
