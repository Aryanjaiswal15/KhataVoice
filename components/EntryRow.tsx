import { t } from "@/lib/i18n";
import { inr } from "@/lib/money";
import type { Entry, Lang } from "@/lib/types";

export default function EntryRow({ e, lang, onDelete }: { e: Entry; lang: Lang; onDelete?: () => void }) {
  const sign = e.kind === "sale" || e.kind === "payment" ? "in" : e.kind === "expense" ? "out" : "owed";
  return (
    <div className="row">
      <div className="grow">
        <div className="title">
          <span className={`badge ${e.kind}`}>{t(lang, e.kind)}</span> {e.customer ?? ""}
        </div>
        <div className="sub">
          {e.date}
          {e.note ? ` · ${e.note}` : ""}
        </div>
      </div>
      <span className={`amt ${sign}`}>{inr(e.amount)}</span>
      {onDelete && (
        <button className="btn small danger" onClick={onDelete} aria-label={`${t(lang, "delete")} ${e.customer ?? ""} ${inr(e.amount)}`}>
          {t(lang, "delete")}
        </button>
      )}
    </div>
  );
}
