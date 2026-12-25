import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, customerBalances, inr, summarize, totalOwed } from "../lib/money";
import { sampleEntries } from "../lib/sample";
import type { Entry } from "../lib/types";

const mk = (kind: Entry["kind"], customer: string | null, amount: number, date = "2026-12-08"): Entry => ({
  id: Math.random().toString(),
  date,
  kind,
  customer,
  amount,
  note: "",
  createdAt: "",
});

test("inr formats Indian grouping", () => {
  assert.equal(inr(1234567), "₹12,34,567");
  assert.equal(inr(500), "₹500");
});

test("addDays crosses month boundaries", () => {
  assert.equal(addDays("2026-12-01", -1), "2026-11-30");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});

test("balances: credit minus payments, case-insensitive names", () => {
  const b = customerBalances([mk("credit", "Ramesh", 1000), mk("payment", "ramesh", 400), mk("credit", "Lakshmi", 200)]);
  assert.equal(b[0].name, "Ramesh");
  assert.equal(b[0].owed, 600);
  assert.equal(totalOwed([mk("credit", "A", 100), mk("payment", "A", 150)]), 0); // overpaid never counts as owed
});

test("summary excludes other periods and credit from cash", () => {
  const s = summarize(
    [mk("sale", null, 1000), mk("expense", null, 300), mk("credit", "A", 500), mk("payment", "B", 200), mk("sale", null, 999, "2026-11-01")],
    "2026-12-01",
    "2026-12-31",
  );
  assert.deepEqual([s.sales, s.expenses, s.creditGiven, s.collected, s.net], [1000, 300, 500, 200, 900]);
});

test("sample data is internally consistent", () => {
  const b = customerBalances(sampleEntries("2026-12-08"));
  assert.equal(b.find((x) => x.name === "Ramesh")?.owed, 700);
  assert.equal(b.find((x) => x.name === "Lakshmi")?.owed, 500);
});
