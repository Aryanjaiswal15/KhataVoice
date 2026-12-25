"use client";

import { useCallback, useEffect, useState } from "react";
import type { Entry, Lang } from "./types";
import { sampleEntries } from "./sample";

const KEY = "khatavoice.entries.v1";
const LANG_KEY = "khatavoice.lang";
const SHOP_KEY = "khatavoice.shop";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: the app keeps working in memory */
  }
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}

export function isEntry(x: unknown): x is Entry {
  const e = x as Entry;
  return (
    !!e &&
    typeof e.id === "string" &&
    typeof e.date === "string" &&
    ["credit", "payment", "sale", "expense"].includes(e.kind) &&
    typeof e.amount === "number" &&
    e.amount > 0
  );
}

/** One shared data model for every screen. Lives only in this browser. */
export function useStore() {
  const [ready, setReady] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [lang, setLangState] = useState<Lang>("en");
  const [shop, setShopState] = useState("my shop");

  useEffect(() => {
    const stored = read<Entry[] | null>(KEY, null);
    if (stored === null) {
      const seed = sampleEntries();
      write(KEY, seed);
      setEntries(seed);
    } else {
      setEntries(stored.filter(isEntry));
    }
    setLangState(read<Lang>(LANG_KEY, "en"));
    setShopState(read<string>(SHOP_KEY, "my shop"));
    setReady(true);
  }, []);

  const commit = useCallback((next: Entry[]) => {
    const sorted = [...next].sort((a, b) => (a.date === b.date ? b.createdAt.localeCompare(a.createdAt) : b.date.localeCompare(a.date)));
    setEntries(sorted);
    write(KEY, sorted);
  }, []);

  const add = useCallback((e: Omit<Entry, "id" | "createdAt">) => commit([{ ...e, id: uid(), createdAt: new Date().toISOString() }, ...entries]), [entries, commit]);
  const remove = useCallback((id: string) => commit(entries.filter((e) => e.id !== id)), [entries, commit]);
  const replaceAll = useCallback((list: Entry[]) => commit(list.filter(isEntry)), [commit]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    write(LANG_KEY, l);
  }, []);
  const setShop = useCallback((s: string) => {
    setShopState(s);
    write(SHOP_KEY, s);
  }, []);

  return { ready, entries, add, remove, replaceAll, lang, setLang, shop, setShop };
}

export type Store = ReturnType<typeof useStore>;
