import assert from "node:assert/strict";
import { test } from "node:test";
import { answerRules } from "../lib/answers";
import { sampleEntries } from "../lib/sample";

const TODAY = "2026-12-08";
const entries = sampleEntries(TODAY);

test("answers a customer balance from records", () => {
  assert.match(answerRules("How much does Ramesh owe me?", entries, "en", TODAY), /₹700/);
  assert.match(answerRules("రమేష్ ఎంత బాకీ", [{ ...entries[0], customer: "రమేష్" }], "te", TODAY), /₹1,200/);
});

test("lists who owes money with a correct total", () => {
  const a = answerRules("who has pending payments?", entries, "en", TODAY);
  assert.match(a, /Ramesh ₹700/);
  assert.match(a, /Total to collect ₹1,550/);
});

test("today's sales", () => {
  assert.match(answerRules("today's sales?", entries, "en", TODAY), /₹1,650/);
});

test("replies in Hindi", () => {
  assert.match(answerRules("Ramesh ka kitna baaki", entries, "hi", TODAY), /बाकी है/);
});

test("unknown question is not invented", () => {
  const a = answerRules("what is the weather", entries, "en", TODAY);
  assert.match(a, /only answer from your saved records/);
});

test("no records means no invented amounts", () => {
  assert.doesNotMatch(answerRules("how much does Zorro owe", [], "en", TODAY), /₹[1-9]/);
});
