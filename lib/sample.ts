import type { Entry } from "./types";
import { addDays, isoDate } from "./money";

/** Fictional starter records so the app is not empty on first launch. */
export function sampleEntries(today: string = isoDate()): Entry[] {
  const rows: [number, Entry["kind"], string | null, number, string][] = [
    [-12, "credit", "Ramesh", 1200, "Groceries on credit"],
    [-9, "sale", null, 2450, "Day sales"],
    [-8, "credit", "Lakshmi", 800, "Rice and oil"],
    [-6, "payment", "Ramesh", 500, "Part payment"],
    [-5, "expense", null, 1800, "Stock from wholesaler"],
    [-3, "credit", "Imran", 350, "Tea and snacks"],
    [-2, "sale", null, 3100, "Day sales"],
    [-1, "payment", "Lakshmi", 300, "Paid by UPI"],
    [0, "sale", null, 1650, "Morning sales"],
  ];
  return rows.map(([d, kind, customer, amount, note], i) => ({
    id: `sample-${i}`,
    date: addDays(today, d),
    kind,
    customer,
    amount,
    note,
    createdAt: new Date().toISOString(),
  }));
}
