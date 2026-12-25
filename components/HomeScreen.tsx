"use client";

import { t } from "@/lib/i18n";
import { customerBalances, inr, isoDate, monthRange, summarize, totalOwed } from "@/lib/money";
import type { Store } from "@/lib/store";
import { Mic } from "./Icons";
import EntryRow from "./EntryRow";

export default function HomeScreen({ store, onLog }: { store: Store; onLog: () => void }) {
  const { entries, lang } = store;
  const today = isoDate();
  const day = summarize(entries, today, today);
  const [from, to] = monthRange(today);
  const month = summarize(entries, from, to);
  const owing = customerBalances(entries).filter((b) => b.owed > 0);

  return (
    <section className="screen">
      <button className="btn primary" onClick={onLog} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: 16, fontSize: 17 }}>
        <Mic width={22} height={22} /> {t(lang, "speakNow")}
      </button>

      <div className="grid2">
        <div className="card stat good">
          <small>{t(lang, "todaySales")}</small>
          <b>{inr(day.sales)}</b>
        </div>
        <div className="card stat warn">
          <small>{t(lang, "toCollect")}</small>
          <b>{inr(totalOwed(entries))}</b>
        </div>
        <div className="card stat">
          <small>{t(lang, "thisMonth")} · {t(lang, "sale")}</small>
          <b>{inr(month.sales)}</b>
        </div>
        <div className="card stat">
          <small>{t(lang, "thisMonth")} · {t(lang, "cashIn")}</small>
          <b>{inr(month.net)}</b>
        </div>
      </div>

      {owing.length > 0 && (
        <>
          <h2>{t(lang, "toCollect")}</h2>
          <div className="card">
            {owing.slice(0, 3).map((b) => (
              <div className="row" key={b.name}>
                <div className="grow">
                  <div className="title">{b.name}</div>
                  <div className="sub">{b.lastDate}</div>
                </div>
                <span className="amt owed">{inr(b.owed)}</span>
              </div>
            ))}
          </div>
        </>
      )}

      <h2>{t(lang, "recent")}</h2>
      <div className="card">
        {entries.length === 0 && <div className="muted">{t(lang, "nothing")}</div>}
        {entries.slice(0, 5).map((e) => (
          <EntryRow key={e.id} e={e} lang={lang} />
        ))}
      </div>
    </section>
  );
}
