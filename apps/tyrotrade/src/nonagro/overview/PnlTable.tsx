import RefreshIcon from "@hugeicons/core-free-icons/RefreshIcon";
import Invoice03Icon from "@hugeicons/core-free-icons/Invoice03Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { LockedCard } from "@/freight/components/overview/LockedCard";
import { useEmCard } from "@/freight/hooks/useEmCard";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import { formatNumber } from "@/freight/lib/format";
import type { RealizedPLMonthRow, RealizedPLTableData } from "@/freight/lib/selectors/realizedPLTable";
import { Chevron, Icon } from "./parts";
import { useEoLocale as useLocale } from "./strings";

const sign = (v: number) => (v > 0 ? "eo-pos" : v < 0 ? "eo-neg" : "eo-muted");

/**
 * Canlı gerçekleşen K&Z, aylık. Satırlar E.M Bakış'ın tablosuyla AYNI seçiciden gelir
 * (`vm.realizedTableInvoice`); burada yalnız sunum farklı: sütunlar Tahmin · Bütçe · Gerçekleşen
 * diye gruplanır, plan nötr, gerçekleşen yeşil/kırmızı, son sütun bütçeye oranı çubukla gösterir.
 * Gerçekleşen hesap kapsamı tamamlanmadıysa o hücreler rakam yerine çizgi taşır.
 * `source` verilirse satırlar oradan gelir (Power BI sürümü): yenileme düğmesi yok, ay ayrıntısını
 * `source.onOpen` açar (verilmezse satırlar tıklanmaz).
 */
export interface PnlTableSource {
  data: RealizedPLTableData;
  title: string;
  subtitle: string;
  onOpen?: (row: RealizedPLMonthRow) => void;
}

export function PnlTable({ vm, usd, i, source }: { vm: EmOverviewModel; usd: (v: number) => string; i: number; source?: PnlTableSource }) {
  const { t } = useLocale();
  const allowed = useEmCard("realized");
  if (!allowed) return <LockedCard titleKey="dash.locked.realized" />;

  const { rows, total } = source?.data ?? vm.realizedTableInvoice;
  const covered = source ? true : vm.monthlyCoversFilter && vm.realizedCoversFilter;
  const open = source ? (source.onOpen ?? null) : vm.openMonthDetailInvoice;
  const busy = vm.rollup.isFetching || vm.realizedMonthly.isFetching;
  const tons = (v: number) => `${formatNumber(Math.round(v))} t`;
  // Gelecek ayın boş hücresi "0" değil çizgi: "sıfır kazandık" ile "henüz yok" ayrı okunur.
  const cell = (v: number, fmt: (n: number) => string, blank: boolean) => (blank && v === 0 ? "—" : fmt(v));
  const real = (v: number, fmt: (n: number) => string, blank: boolean) => (covered ? cell(v, fmt, blank) : "—");

  const line = (r: RealizedPLMonthRow, foot = false) => {
    const blank = r.isFuture && !foot;
    const ratio = covered ? r.plToBudgetPct : null;
    return (
      <>
        <td>{cell(r.projQtyTons, tons, blank)}</td>
        <td>{cell(r.projRevenueUsd, usd, blank)}</td>
        <td>{cell(r.projPLUsd, usd, blank)}</td>
        <td className="sep">{cell(r.budgetUsd, usd, false)}</td>
        <td className="sep">{real(r.realQtyTons, tons, blank)}</td>
        <td>{real(r.realRevenueUsd, usd, blank)}</td>
        <td className={covered && r.realPLUsd !== 0 ? sign(r.realPLUsd) : undefined}>{real(r.realPLUsd, usd, blank)}</td>
        <td className="sep">
          {ratio == null || (blank && ratio === 0) ? (
            "—"
          ) : (
            <span className="eo-ratio">
              <span className="bar" aria-hidden="true">
                <i data-tone={ratio < 0 ? "bad" : ratio >= 100 ? "good" : undefined} style={{ width: `${Math.max(0, Math.min(100, Math.abs(ratio)))}%` }} />
              </span>
              <span className={ratio < 0 ? "eo-neg" : ratio >= 100 ? "eo-pos" : undefined}>{t("eo.pct", { v: formatNumber(ratio, 1) })}</span>
            </span>
          )}
        </td>
      </>
    );
  };

  return (
    <div className="eo-card eo-tile eo-rise" style={{ ["--i" as string]: i }}>
      <div className="eo-row eo-tile-head" style={{ marginBottom: "0.75rem" }}>
        <Icon icon={Invoice03Icon} />
        <div className="eo-sp">
          <div className="eo-eyebrow" role="heading" aria-level={3}>{source?.title ?? t("dash.rpl.title")}</div>
          <div className="eo-sub">{source?.subtitle ?? `${vm.fyShortLabel} · ${t("dash.rpl.subtitleInvoice")}`}</div>
        </div>
        {/* Telefonda yalnız ikon (dolgulu daire, başlıkla aynı hizada); adı düğmenin adında. */}
        {!source && (
          <button
            type="button"
            className="eo-ghost eo-tile-refresh"
            disabled={busy}
            onClick={vm.handleRealizedRefresh}
            aria-label={t(busy ? "eo.list.loading" : "eo.table.refresh")}
          >
            <HugeiconsIcon icon={RefreshIcon} size={16} strokeWidth={2} className={busy ? "animate-spin" : undefined} aria-hidden="true" />
            <span className="lb">{t(busy ? "eo.list.loading" : "eo.table.refresh")}</span>
          </button>
        )}
      </div>
      {/* Dar ekranda tablo yerine ay kartları: gerçekleşen K&Z, bütçe, tahmin ve bütçeye oran. Ayrıntı için karta dokunulur. */}
      <ul className="eo-pl-list">
        {[...rows, total].map((r) => {
          const foot = r === total;
          const blank = r.isFuture && !foot;
          const ratio = covered ? r.plToBudgetPct : null;
          const body = (
            <>
              <span className="top">
                <b>{r.monthLabel}</b>
                <span className={`fig ${covered && r.realPLUsd !== 0 ? sign(r.realPLUsd) : "eo-muted"}`}>{real(r.realPLUsd, usd, blank)}</span>
                {!foot && open && <Chevron />}
              </span>
              <span className="sub">
                <span>{t("eo.bullet.budget")} <b>{cell(r.budgetUsd, usd, false)}</b></span>
                <span>{t("eo.bullet.forecast")} <b>{cell(r.projPLUsd, usd, blank)}</b></span>
                {ratio != null && !(blank && ratio === 0) && (
                  <span className={ratio < 0 ? "eo-neg" : ratio >= 100 ? "eo-pos" : undefined}>{t("eo.pct", { v: formatNumber(ratio, 1) })}</span>
                )}
              </span>
              {ratio != null && !(blank && ratio === 0) && (
                <span className="bar" aria-hidden="true">
                  <i data-tone={ratio < 0 ? "bad" : ratio >= 100 ? "good" : undefined} style={{ width: `${Math.max(0, Math.min(100, Math.abs(ratio)))}%` }} />
                </span>
              )}
            </>
          );
          return (
            <li key={r.monthKey} data-dim={blank ? "" : undefined} data-total={foot ? "" : undefined}>
              {foot || !open ? (
                <div className="row">{body}</div>
              ) : (
                <button type="button" className="row" aria-label={t("eo.table.open", { month: r.monthLabel })} onClick={() => open(r)}>
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <div className="eo-tw eo-pl-wide">
        <table className="eo-table">
          <thead>
            <tr className="grp">
              <th />
              <th colSpan={3}><i className="eo-dot" data-k="fc" />{t("eo.bullet.forecast")}</th>
              <th className="sep"><i className="eo-dot" />{t("eo.bullet.budget")}</th>
              <th colSpan={3} className="sep"><i className="eo-dot" data-k="re" />{t("eo.bullet.realized")}</th>
              <th className="sep">{t("eo.table.ratio")}</th>
            </tr>
            <tr>
              <th>{t("dash.rpl.month")}</th>
              <th>{t("dash.rpl.qtyShort")}</th>
              <th>{t("dash.rpl.revenueShort")}</th>
              <th>MC</th>
              <th className="sep">MC</th>
              <th className="sep">{t("dash.rpl.qtyShort")}</th>
              <th>{t("dash.rpl.revenueShort")}</th>
              <th>MC</th>
              <th className="sep" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.monthKey}
                data-dim={r.isFuture ? "" : undefined}
                data-static={open ? undefined : ""}
                onClick={open ? () => open(r) : undefined}
              >
                <td>
                  {/* Klavye ve ekran okuyucu için gerçek düğme; satırın tıklaması fareye kolaylık. */}
                  {open ? (
                    <button type="button" className="eo-rowbtn" aria-label={t("eo.table.open", { month: r.monthLabel })}>
                      {r.monthLabel}
                      <Chevron />
                    </button>
                  ) : (
                    r.monthLabel
                  )}
                </td>
                {line(r)}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td>{total.monthLabel}</td>
              {line(total, true)}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
