import type { Entry } from "./types";

export function inr(n: number): string {
  const v = Math.round(n * 100) / 100;
  return "₹" + v.toLocaleString("en-IN");
}

export function isoDate(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return isoDate(new Date(y, m - 1, d + days));
}

export function monthKey(iso: string): string {
  return iso.slice(0, 7);
}

export interface CustomerBalance {
  name: string;
  credit: number;
  paid: number;
  owed: number;
  lastDate: string;
}

/** Per-customer ledger: owed = credit given - payments received. */
export function customerBalances(entries: Entry[]): CustomerBalance[] {
  const map = new Map<string, CustomerBalance>();
  for (const e of entries) {
    if (!e.customer) continue;
    if (e.kind !== "credit" && e.kind !== "payment") continue;
    const key = e.customer.trim().toLowerCase();
    let b = map.get(key);
    if (!b) {
      b = { name: e.customer.trim(), credit: 0, paid: 0, owed: 0, lastDate: e.date };
      map.set(key, b);
    }
    if (e.kind === "credit") b.credit += e.amount;
    else b.paid += e.amount;
    if (e.date > b.lastDate) b.lastDate = e.date;
  }
  const out = [...map.values()].map((b) => ({ ...b, owed: round(b.credit - b.paid) }));
  return out.sort((a, b) => b.owed - a.owed);
}

export interface Summary {
  sales: number;
  expenses: number;
  creditGiven: number;
  collected: number;
  /** Cash in hand movement: sales + collected - expenses */
  net: number;
  count: number;
}

export function summarize(entries: Entry[], from: string, to: string): Summary {
  const s: Summary = { sales: 0, expenses: 0, creditGiven: 0, collected: 0, net: 0, count: 0 };
  for (const e of entries) {
    if (e.date < from || e.date > to) continue;
    s.count++;
    if (e.kind === "sale") s.sales += e.amount;
    else if (e.kind === "expense") s.expenses += e.amount;
    else if (e.kind === "credit") s.creditGiven += e.amount;
    else s.collected += e.amount;
  }
  s.net = round(s.sales + s.collected - s.expenses);
  return s;
}

export function monthRange(iso: string): [string, string] {
  return [`${monthKey(iso)}-01`, `${monthKey(iso)}-31`];
}

export function totalOwed(entries: Entry[]): number {
  return round(customerBalances(entries).reduce((a, b) => a + Math.max(0, b.owed), 0));
}

export function round(n: number): number {
  return Math.round(n * 100) / 100;
}
