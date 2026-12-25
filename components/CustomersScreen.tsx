"use client";

import { useState } from "react";
import { reminderText, t } from "@/lib/i18n";
import { customerBalances, inr, isoDate } from "@/lib/money";
import type { Store } from "@/lib/store";

export default function CustomersScreen({ store, notify }: { store: Store; notify: (m: string) => void }) {
  const { entries, lang, shop, add } = store;
  const balances = customerBalances(entries);
  const [open, setOpen] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const draftFor = (name: string, owed: number) => drafts[name] ?? reminderText(lang, name, inr(owed), shop);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      notify(t(lang, "copied"));
    } catch {
      notify(t(lang, "tryAgain"));
    }
  }

  async function share(text: string) {
    if (navigator.share) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        /* cancelled */
      }
    }
    copy(text);
  }

  return (
    <section className="screen">
      <div className="card">
        {balances.length === 0 && <div className="muted">{t(lang, "nothing")}</div>}
        {balances.map((b) => (
          <div key={b.name} style={{ borderTop: "1px solid var(--line)", padding: "10px 0" }}>
            <div className="row" style={{ border: 0, padding: 0 }}>
              <div className="grow">
                <div className="title">{b.name}</div>
                <div className="sub">
                  {inr(b.credit)} → {inr(b.paid)}
                </div>
              </div>
              {b.owed > 0 ? <span className="amt owed">{inr(b.owed)}</span> : <span className="badge payment">{t(lang, "clear")}</span>}
            </div>
            {b.owed > 0 && (
              <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                <button className="btn small" onClick={() => setOpen(open === b.name ? null : b.name)} aria-expanded={open === b.name}>
                  {t(lang, "reminder")}
                </button>
                <button
                  className="btn small"
                  onClick={() => {
                    add({ date: isoDate(), kind: "payment", customer: b.name, amount: b.owed, note: t(lang, "markPaid") });
                    notify(t(lang, "saved"));
                  }}
                >
                  {t(lang, "markPaid")}
                </button>
              </div>
            )}
            {open === b.name && (
              <div style={{ display: "grid", gap: 8, marginTop: 10 }}>
                <textarea rows={3} value={draftFor(b.name, b.owed)} onChange={(e) => setDrafts({ ...drafts, [b.name]: e.target.value })} aria-label={t(lang, "reminder")} />
                <div style={{ display: "flex", gap: 8 }}>
                  <button className="btn small primary" onClick={() => copy(draftFor(b.name, b.owed))}>
                    {t(lang, "copy")}
                  </button>
                  <button className="btn small" onClick={() => share(draftFor(b.name, b.owed))}>
                    {t(lang, "share")}
                  </button>
                </div>
                <div className="muted">KhataVoice never contacts anyone for you. You send it yourself.</div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
