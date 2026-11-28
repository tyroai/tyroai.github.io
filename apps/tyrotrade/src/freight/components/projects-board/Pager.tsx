import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import { PAGE_SIZES, pageButtons } from "./model";
import { usePjsLocale } from "./strings";

/**
 * Tablonun sayfalama çubuğu: solda gösterilen aralık, ortada sayfa düğmeleri, sağda sayfa boyu.
 * Dar ekranda sayfa düğmeleri "2 / 14" yazısına iner; önceki · sonraki her genişlikte durur.
 */
export function Pager({
  page,
  pages,
  from,
  to,
  total,
  size,
  onPage,
  onSize,
}: {
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
  size: number;
  onPage: (i: number) => void;
  onSize: (n: number) => void;
}) {
  const { t } = usePjsLocale();
  return (
    <nav className="pjs-pager" aria-label={t("pjs.pager")}>
      <span className="range">{t("pjs.range", { from, to, total })}</span>
      <div className="pages">
        <button type="button" className="evo-btn" data-icon="" disabled={page === 0} onClick={() => onPage(page - 1)} aria-label={t("pjs.prev")} title={t("pjs.prev")}>
          <HugeiconsIcon icon={ArrowLeft01Icon} size={16} strokeWidth={1.8} />
        </button>
        <span className="list">
          {pageButtons(page, pages).map((i, k) =>
            i === null ? (
              <span key={`gap${k}`} className="gap" aria-hidden="true">
                …
              </span>
            ) : (
              <button key={i} type="button" aria-current={i === page ? "page" : undefined} onClick={() => onPage(i)} aria-label={t("pjs.page", { n: i + 1 })}>
                {i + 1}
              </button>
            ),
          )}
        </span>
        <span className="compact" aria-hidden="true">
          {t("pjs.pageOf", { n: page + 1, total: pages })}
        </span>
        <button type="button" className="evo-btn" data-icon="" disabled={page >= pages - 1} onClick={() => onPage(page + 1)} aria-label={t("pjs.next")} title={t("pjs.next")}>
          <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={1.8} />
        </button>
      </div>
      <div className="evo-seg size" role="group" aria-label={t("pjs.pageSize")}>
        {PAGE_SIZES.map((n) => (
          <button key={n} type="button" aria-pressed={size === n} onClick={() => onSize(n)}>
            {n}
          </button>
        ))}
      </div>
    </nav>
  );
}
