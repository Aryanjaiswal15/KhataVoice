"use client";

import { useRef } from "react";
import { t } from "@/lib/i18n";
import type { Store } from "@/lib/store";
import { isEntry } from "@/lib/store";

export default function ProfileScreen({ store, aiOn, notify }: { store: Store; aiOn: boolean | null; notify: (m: string) => void }) {
  const { lang, entries, shop, setShop, replaceAll } = store;
  const file = useRef<HTMLInputElement>(null);

  function backup() {
    const blob = new Blob([JSON.stringify({ app: "khatavoice", version: 1, entries }, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `khatavoice-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function restore(f: File | undefined) {
    if (!f) return;
    try {
      const data = JSON.parse(await f.text());
      const list = Array.isArray(data) ? data : data.entries;
      if (!Array.isArray(list)) throw new Error("bad file");
      const valid = list.filter(isEntry);
      replaceAll(valid);
      notify(`${valid.length} ✓`);
    } catch {
      notify(t(lang, "tryAgain"));
    }
    if (file.current) file.current.value = "";
  }

  return (
    <section className="screen">
      <div className="card" style={{ display: "grid", gap: 10 }}>
        <label>
          Shop name
          <input value={shop} onChange={(e) => setShop(e.target.value)} />
        </label>
      </div>

      <h2>{t(lang, "status")}</h2>
      <div className="card" role="status">
        <b>{aiOn === null ? "…" : aiOn ? "● " + t(lang, "aiOn") : "○ " + t(lang, "aiOff")}</b>
        <div className="muted" style={{ marginTop: 6 }}>
          Voice input and spoken answers use your browser. Entries stay on this device.
        </div>
      </div>

      <h2>Privacy &amp; data</h2>
      <div className="card" style={{ display: "grid", gap: 10 }}>
        <button className="btn" onClick={backup}>{t(lang, "backup")}</button>
        <button className="btn" onClick={() => file.current?.click()}>{t(lang, "restore")}</button>
        <input ref={file} type="file" accept="application/json" hidden onChange={(e) => restore(e.target.files?.[0])} />
        <button
          className="btn danger"
          onClick={() => {
            if (confirm(t(lang, "wipeConfirm"))) {
              replaceAll([]);
              notify(t(lang, "delete"));
            }
          }}
        >
          {t(lang, "wipe")}
        </button>
      </div>
    </section>
  );
}
