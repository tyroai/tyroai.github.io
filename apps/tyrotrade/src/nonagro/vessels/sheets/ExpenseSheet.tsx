import * as React from "react";
import BalanceScaleIcon from "@hugeicons/core-free-icons/BalanceScaleIcon";
import { useExpenseComparison } from "@/freight/hooks/useExpenseComparison";
import { useProjectExpenseLines } from "@/freight/hooks/useProjectExpenseLines";
import { formatCurrency, formatNumber } from "@/freight/lib/format";
import { selectEstimateTotal } from "@/freight/lib/selectors/project";
import { realizedExpenseLines, sumUsd } from "@/freight/lib/selectors/voyageFigures";
import { dayY, usd, usdM, usePct, useVoyageName } from "../fmt";
import type { Voyage } from "../model";
import { useEvoLocale } from "../strings";
import { EvoSheet, FoldRow, RecLine, SecHead, ShareBar } from "./EvoSheet";

/**
 * Gider dökümü: gerçekleşen kalemler (masraf koduna göre gruplu, basınca fişleri) ve tahmini kalemler
 * (birim × ton). İki taraf kod kod eşleştirilmez: tahmini ve gerçekleşen çoğu zaman farklı kodla
 * yazılır (ör. ihracat ve ithalat navlunu); kodu öteki tarafta da geçen kalem işaretlenir. Kalemler
 * Sefer Takibi'ndeki çekmeceyle aynı kancadan (`useExpenseComparison`), toplamlar kartla aynı.
 */
export function ExpenseSheet({ v, open, onOpenChange }: { v: Voyage; open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = useEvoLocale();
  const pct = usePct();
  const name = useVoyageName();
  const q = useProjectExpenseLines(v.no);
  const { realizedItems, estimateItems, estimateCodes, realizedCodes } = useExpenseComparison(v.project, q.rows);
  const expected = selectEstimateTotal(v.project);
  const realLines = React.useMemo(() => realizedExpenseLines(q.rows), [q.rows]);
  const realized = sumUsd(realLines);
  const diff = realized - expected;
  const has = realLines.length > 0;
  const realMax = Math.max(1, ...realizedItems.map((r) => Math.abs(r.totalUsd)));
  const estMax = Math.max(1, ...estimateItems.map((e) => Math.abs(e.totalUsd)));
  const top = realizedItems[0];
  // Pay, gider yönündeki kalemlerin toplamına göre: iadeler (eksi) toplamı daraltıp payı şişirmesin.
  const gross = realizedItems.reduce((sum, r) => sum + Math.max(0, r.totalUsd), 0);
  const signed = (x: number) => `${x > 0 ? "+" : x < 0 ? "−" : ""}${usdM(Math.abs(x))}`;
  const money = (x: number) => `${x < 0 ? "−" : ""}${usdM(Math.abs(x))}`;

  const note = !has
    ? t(q.isFetching ? "evo.xs.loading" : "evo.xs.note.none")
    : top && top.totalUsd > 0 && gross > 0
      ? t("evo.xs.note.top", { name: top.name, usd: money(top.totalUsd), pct: pct((top.totalUsd / gross) * 100) })
      : undefined;

  return (
    <EvoSheet
      open={open}
      onOpenChange={onOpenChange}
      icon={BalanceScaleIcon}
      title={t("evo.xs.title")}
      subtitle={`${name(v)} · ${v.no}`}
      kpis={[
        { label: t("evo.xs.estimated"), value: usdM(expected) },
        { label: t("evo.xs.realized"), value: has ? usdM(realized) : "—", sub: has && expected > 0 ? t("evo.xs.ofEst", { pct: pct((realized / expected) * 100) }) : undefined, tone: "accent" },
        { label: t("evo.xs.diff"), value: has ? signed(diff) : "—", sub: has && expected > 0 ? `${diff < 0 ? "−" : "+"}${pct(Math.abs((diff / expected) * 100))}` : undefined, tone: has ? (diff > 0 ? "neg" : "pos") : undefined },
        { label: t("evo.xs.records"), value: String(realLines.length) },
      ]}
      note={note}
    >
      {(menu) => (
        <>
          <SecHead k="real" title={t("evo.xs.realItems")} n={realizedItems.length} total={has ? usdM(realized) : "—"} cols={[t("evo.xs.col.item"), t("evo.xs.col.records"), t("evo.xs.col.amount")]} />
          {!realizedItems.length && <p className="evo-xs-empty">{t(q.isFetching ? "evo.xs.loading" : "evo.xs.noReal")}</p>}
          {realizedItems.map((it) => (
            <FoldRow
              key={it.key}
              name={it.name}
              tag={estimateCodes.has(it.code) ? t("evo.xs.inEst") : undefined}
              sub={it.code !== "—" && it.code !== it.name ? it.code : undefined}
              bar={<ShareBar k="real" value={it.totalUsd} max={realMax} />}
              cells={[{ value: String(it.rowCount), tone: "mut" }, { value: money(it.totalUsd), tone: it.totalUsd < 0 ? "pos" : undefined }]}
            >
              {it.records.map((rec, i) => (
                <RecLine
                  key={`${rec.expenseNum}-${i}`}
                  ident={rec.expenseNum || undefined}
                  // Açıklama kalemin adını tekrar ediyorsa yazılmaz: satırda yalnız yeni bilgi kalır.
                  name={rec.description && rec.description.toLocaleUpperCase("tr") !== it.name.toLocaleUpperCase("tr") ? rec.description : undefined}
                  sub={[rec.transDate ? dayY(rec.transDate) : "", rec.currency !== "USD" ? formatCurrency(rec.nativeAmount, rec.currency) : ""].filter(Boolean).join(" · ")}
                  value={`${rec.usd < 0 ? "−" : ""}${usd(Math.abs(rec.usd))}`}
                  tone={rec.usd < 0 ? "pos" : undefined}
                  onMenu={(e) =>
                    menu.open(e, {
                      context: `${t("evo.xs.realized")} — ${it.name}${rec.expenseNum ? ` · ${rec.expenseNum}` : ""}`,
                      value: usd(Math.abs(rec.usd)),
                      voucher: rec.expenseNum || undefined,
                      kind: "expense",
                      project: v.no,
                    })
                  }
                />
              ))}
            </FoldRow>
          ))}
          <SecHead k="est" title={t("evo.xs.estItems")} n={estimateItems.length} total={usdM(expected)} cols={[t("evo.xs.col.item"), t("evo.xs.col.unit"), t("evo.xs.col.amount")]} />
          {!estimateItems.length && <p className="evo-xs-empty">{t("evo.xs.noEst")}</p>}
          {estimateItems.map((e, i) => (
            <FoldRow
              key={`${e.code}-${i}`}
              name={e.name}
              tag={realizedCodes.has(e.code) ? t("evo.xs.inReal") : undefined}
              sub={[e.code !== "—" && e.code !== e.name ? e.code : "", t("evo.xs.perTon", { v: formatNumber(e.unitPriceUsd, 2), t: formatNumber(e.tons, 0) })].filter(Boolean).join(" · ")}
              bar={<ShareBar k="est" value={e.totalUsd} max={estMax} />}
              cells={[{ value: `${formatNumber(e.unitPriceUsd, 2)} $/t`, tone: "mut" }, { value: usdM(e.totalUsd) }]}
            />
          ))}
          <p className="evo-xs-hint">{t("evo.xs.menuHint")}</p>
        </>
      )}
    </EvoSheet>
  );
}
