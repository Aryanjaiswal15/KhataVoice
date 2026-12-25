"use client";

import { useCallback, useEffect, useState } from "react";
import { LANGS, t } from "@/lib/i18n";
import { useStore } from "@/lib/store";
import { Book, Chat, Home, Mic, User, Users } from "./Icons";
import AskScreen from "./AskScreen";
import CustomersScreen from "./CustomersScreen";
import HomeScreen from "./HomeScreen";
import LedgerScreen from "./LedgerScreen";
import LogFlow from "./LogFlow";
import ProfileScreen from "./ProfileScreen";

type Tab = "home" | "ledger" | "customers" | "ask" | "profile";

export default function App() {
  const store = useStore();
  const { lang, setLang, ready } = store;
  const [tab, setTab] = useState<Tab>("home");
  const [logging, setLogging] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [aiOn, setAiOn] = useState<boolean | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then((d) => setAiOn(!!d.ai))
      .catch(() => setAiOn(false));
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  if (!ready) return <main className="app" aria-busy="true" />;

  const tabs: { id: Tab; icon: React.ReactNode }[] = [
    { id: "home", icon: <Home /> },
    { id: "ledger", icon: <Book /> },
    { id: "customers", icon: <Users /> },
    { id: "ask", icon: <Chat /> },
    { id: "profile", icon: <User /> },
  ];
  const tabBtn = (x: { id: Tab; icon: React.ReactNode }) => (
    <button key={x.id} className="tab" aria-current={tab === x.id ? "page" : undefined} onClick={() => setTab(x.id)}>
      {x.icon}
      {t(lang, x.id)}
    </button>
  );

  return (
    <main className="app">
      <header className="top">
        <div className="brand">
          <img src="/icon.svg" alt="" />
          <div>
            <b>{t(lang, "appName")}</b>
            <small>{t(lang, "tagline")}</small>
          </div>
        </div>
        <div className="langs" role="group" aria-label="Language">
          {LANGS.map((l) => (
            <button key={l.code} aria-pressed={lang === l.code} onClick={() => setLang(l.code)}>
              {l.label}
            </button>
          ))}
        </div>
      </header>

      {tab === "home" && <HomeScreen store={store} onLog={() => setLogging(true)} />}
      {tab === "ledger" && <LedgerScreen store={store} notify={notify} />}
      {tab === "customers" && <CustomersScreen store={store} notify={notify} />}
      {tab === "ask" && <AskScreen store={store} />}
      {tab === "profile" && <ProfileScreen store={store} aiOn={aiOn} notify={notify} />}

      <nav className="nav" aria-label="Main">
        <div className="nav-inner">
          {tabBtn(tabs[0])}
          {tabBtn(tabs[1])}
          <button className="mic" aria-label={t(lang, "speakNow")} onClick={() => setLogging(true)}>
            <Mic />
          </button>
          {tabBtn(tabs[2])}
          {tabBtn(tabs[3])}
          {tabBtn(tabs[4])}
        </div>
      </nav>

      {logging && (
        <LogFlow
          store={store}
          onClose={() => setLogging(false)}
          onSaved={() => {
            setLogging(false);
            notify(t(lang, "saved"));
          }}
        />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}
