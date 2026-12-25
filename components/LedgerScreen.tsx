"use client";

import { useMemo, useState } from "react";
import { KINDS, t } from "@/lib/i18n";
import type { Store } from "@/lib/store";
import type { Kind } from "@/lib/types";
import EntryRow from "./EntryRow";

export default function LedgerScreen({ store, notify }: { store: Store; notify: (m: string) => void }) {
  const { entries, lang, remove } = store;
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<Kind | "all">("all");

  const shown = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return entries.filter(
      (e) =>
        (kind === "all" || e.kind === kind) &&
        (!ql || (e.customer ?? "").toLowerCase().includes(ql) || e.note.toLowerCase().includes(ql) || e.date.includes(ql)),
    );
  }, [entries, q, kind]);

  return (
    <section className="screen">
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="🔍  Search name, note, date" aria-label="Search" />
      <div className="chips" role="group" aria-label="Filter">
        <button className="chip" aria-pressed={kind === "all"} style={kind === "all" ? { background: "var(--brand)", color: "#fff" } : undefined} onClick={() => setKind("all")}>
          All
        </button>
        {KINDS.map((k) => (
          <button key={k} className="chip" aria-pressed={kind === k} style={kind === k ? { background: "var(--brand)", color: "#fff" } : undefined} onClick={() => setKind(k)}>
            {t(lang, k)}
          </button>
        ))}
      </div>
      <div className="card">
        {shown.length === 0 && <div className="muted">{t(lang, "nothing")}</div>}
        {shown.map((e) => (
          <EntryRow
            key={e.id}
            e={e}
            lang={lang}
            onDelete={() => {
              remove(e.id);
              notify(t(lang, "delete"));
            }}
          />
        ))}
      </div>
    </section>
  );
}
