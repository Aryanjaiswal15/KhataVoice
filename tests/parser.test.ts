import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanName, detectKind, extractAmount, extractRules, missingFields } from "../lib/parser";

const TODAY = "2026-12-08";

test("amount: digits, commas and suffixes", () => {
  assert.equal(extractAmount("Ramesh ko 500 ka udhaar"), 500);
  assert.equal(extractAmount("sold for 1,250 rupees"), 1250);
  assert.equal(extractAmount("2 hazaar"), 2000);
  assert.equal(extractAmount("5k expense"), 5000);
});

test("amount: number words in English, Hindi and Telugu", () => {
  assert.equal(extractAmount("five hundred"), 500);
  assert.equal(extractAmount("two thousand five hundred"), 2500);
  assert.equal(extractAmount("paanch sau"), 500);
  assert.equal(extractAmount("do hazaar"), 2000);
  assert.equal(extractAmount("ఐదు వందలు"), 500);
});

test("amount: absent when not said (never guessed)", () => {
  assert.equal(extractAmount("gave Ramesh some rice on credit"), null);
  assert.equal(extractAmount("what do I owe"), null); // 'do' alone is not a number
});

test("kind detection and ordering", () => {
  assert.equal(detectKind("Ramesh ko 500 ka udhaar diya"), "credit");
  assert.equal(detectKind("sold on credit to Lakshmi 300"), "credit");
  assert.equal(detectKind("Ramesh paid back 200"), "payment");
  assert.equal(detectKind("Ramesh ne 200 wapas diye"), "payment");
  assert.equal(detectKind("today sales 1500"), "sale");
  assert.equal(detectKind("spent 800 on stock"), "expense");
  assert.equal(detectKind("రమేష్ కి 500 అప్పు ఇచ్చాను"), "credit");
});

test("ambiguous note leaves kind null so the app asks", () => {
  assert.equal(detectKind("Ramesh ko 500 diya"), null);
});

test("extraction: credit with customer and amount", () => {
  const e = extractRules("Ramesh ko 500 ka udhaar diya", [], TODAY);
  assert.deepEqual([e.kind, e.customer, e.amount, e.date], ["credit", "Ramesh", 500, null]);
  assert.deepEqual(missingFields(e), []);
});

test("extraction: known customers are matched", () => {
  const e = extractRules("lakshmi paid 300", ["Lakshmi"], TODAY);
  assert.equal(e.customer, "Lakshmi");
  assert.equal(e.kind, "payment");
});

test("extraction: Telugu customer name", () => {
  const e = extractRules("రమేష్ కి 500 అప్పు ఇచ్చాను", [], TODAY);
  assert.equal(e.customer, "రమేష్");
  assert.equal(e.amount, 500);
});

test("extraction: yesterday resolves relative to today", () => {
  assert.equal(extractRules("kal 300 ka kharcha", [], TODAY).date, "2026-12-07");
  assert.equal(extractRules("sold 300 yesterday", [], TODAY).date, "2026-12-07");
});

test("missing fields drive clarifying questions", () => {
  assert.deepEqual(missingFields(extractRules("Ramesh ko 500 diya", [], TODAY)), ["kind"]);
});

test("missing: kind first, then customer, then amount", () => {
  const e = extractRules("gave some rice", [], TODAY);
  assert.deepEqual(missingFields(e), ["kind", "amount"]);
  assert.deepEqual(missingFields({ ...e, kind: "credit" }), ["customer", "amount"]);
  assert.deepEqual(missingFields({ ...e, kind: "sale" }), ["amount"]);
});

test("cleanName strips filler words", () => {
  assert.equal(cleanName("it's for Ramesh"), "Ramesh");
  assert.equal(cleanName("suresh"), "Suresh");
});
