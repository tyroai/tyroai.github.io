import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon";
import ContainerIcon from "@hugeicons/core-free-icons/ContainerIcon";
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon";
import Wallet01Icon from "@hugeicons/core-free-icons/Wallet01Icon";
import { AnimatedNumber } from "@/freight/components/dashboard/AnimatedNumber";
import { requestOpenChat, setPendingAsk } from "@/lib/chatBus";
import { useEoLocale as useLocale } from "./strings";
import { getNumberLocale } from "@/lib/numberLocale";
import type { Insight, InsightTarget, VesselExposure } from "./model";
import type { EnergyOverviewViewModel, VoyageList } from "./useEnergyOverviewModel";

export type ListKind = "dem" | "det" | "pay";

export function Icon({ icon, tone, size = 16 }: { icon: IconSvgElement; tone?: "warn" | "ai"; size?: number }) {
  return (
    <span className="eo-ic" data-tone={tone} aria-hidden="true">
      <HugeiconsIcon icon={icon} size={size} strokeWidth={1.8} />
    </span>
  );
}

export const Chevron = () => (
  <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={1.8} className="eo-chev" aria-hidden="true" />
);

const clamp = (v: number) => Math.max(0, Math.min(100, v));

/** Yüzde metni sözlükten: TR `%18`, EN `18%`. */
export function usePct() {
  const { t } = useLocale();
  const fmt = new Intl.NumberFormat(getNumberLocale(), { maximumFractionDigits: 1 });
  return (part: number, whole: number) => t("eo.pct", { v: fmt.format(whole > 0 ? (part / whole) * 100 : 0) });
}

/** Bütçe çubuğu: tam uzunluk yıllık bütçe; gerçekleşen, tahmin ve bugüne kadarki bütçe üstünde. */
export function Bullet({ m }: { m: EnergyOverviewViewModel }) {
  const { t } = useLocale();
  const pct = usePct();
  const b = m.budget;
  if (!b) return null;
  const forecast = m.cards.period ? m.perf.estPL : null;
  const w = (v: number) => `${clamp((v / b.total) * 100)}%`;
  return (
    <div>
      <div className="eo-bt" role="img" aria-label={t("eo.bullet.aria", { pct: pct(b.realized, b.total) })}>
        {forecast != null && <i className="fc" style={{ width: w(forecast) }} />}
        <i className="re" style={{ width: w(b.realized) }} />
        <u style={{ insetInlineStart: w(b.ytd) }} />
      </div>
      <div className="eo-bl">
        <span>
          <i className="eo-dot" data-k="re" />
          {t("eo.bullet.realized")} <b>{pct(b.realized, b.total)}</b>
        </span>
        <span>
          <i className="eo-tick" />
          {t("eo.bullet.ytd", { month: b.lastMonth })} <b>{m.usd(b.ytd)}</b>
        </span>
        {forecast != null && (
          <span>
            <i className="eo-dot" data-k="fc" />
            {t("eo.bullet.forecast")} <b>{m.usd(forecast)}</b>
          </span>
        )}
        <span className="end">
          {t("eo.bullet.budget")} <b>{m.usd(b.total)}</b>
        </span>
      </div>
    </div>
  );
}

const LIST_META: Record<ListKind, { icon: IconSvgElement; titleKey: string; tone?: "warn" }> = {
  dem: { icon: Clock01Icon, titleKey: "ov.demurrage.tab.demurrage", tone: "warn" },
  det: { icon: ContainerIcon, titleKey: "ov.demurrage.tab.detention", tone: "warn" },
  pay: { icon: Wallet01Icon, titleKey: "ov.pending.title" },
};

export type OpenList = (kind: ListKind, from: HTMLElement) => void;

/** Listenin paylarını gösteren ince çubuk: en büyük sefer en koyu. */
function Share({ list, tone }: { list: VoyageList; tone?: "warn" }) {
  const rows = list.rows.filter((r) => r.usd > 0).slice(0, 6);
  return (
    <div className="eo-share" data-tone={tone ? undefined : "ink"} aria-hidden="true">
      {rows.map((r, i) => (
        <i key={r.projectNo} style={{ flex: r.usd, ["--k" as string]: i }} />
      ))}
    </div>
  );
}

function listSummary(list: VoyageList, t: ReturnType<typeof useLocale>["t"], usd: (v: number) => string) {
  if (list.state === "loading") return t("eo.list.loading");
  if (list.state === "error") return t("eo.list.error");
  const top = list.rows.find((r) => r.usd > 0);
  if (!top) return t("eo.list.empty");
  return t("eo.list.summary", { n: list.count, vessel: top.label || top.projectNo, amount: usd(top.usd) });
}

/** Dikkat kartı: demuraj, detention ya da ödeme bekleyen; iki görünümde de aynı bileşen. */
export function Attention({
  kind,
  list,
  usd,
  onOpen,
  i,
}: {
  kind: ListKind;
  list: VoyageList;
  usd: (v: number) => string;
  onOpen: OpenList;
  i: number;
}) {
  const { t } = useLocale();
  const meta = LIST_META[kind];
  return (
    <button type="button" className="eo-card eo-tile eo-rise" style={{ ["--i" as string]: i }} onClick={(e) => onOpen(kind, e.currentTarget)}>
      <div className="eo-row">
        <Icon icon={meta.icon} tone={meta.tone} />
        <div className="eo-eyebrow" role="heading" aria-level={3}>{t(meta.titleKey)}</div>
        <span className="eo-sp" />
        <Chevron />
      </div>
      <div className="eo-big eo-num" style={{ margin: "0.75rem 0 0.125rem" }}>
        {list.state === "ready" ? <AnimatedNumber value={list.total} preset="currency" currency="USD" /> : "—"}
      </div>
      <div className="eo-sub" style={{ marginBottom: "0.75rem" }}>
        {listSummary(list, t, usd)}
      </div>
      <Share list={list} tone={meta.tone} />
    </button>
  );
}

/** Keskin görünümdeki sefer kartı: başlıkta toplam, altında ilk üç sefer. */
export function ListCard({
  kind,
  list,
  usd,
  onOpen,
  i,
  limit = 3,
}: {
  kind: ListKind;
  list: VoyageList;
  usd: (v: number) => string;
  onOpen: OpenList;
  i: number;
  limit?: number;
}) {
  const { t } = useLocale();
  const meta = LIST_META[kind];
  const rows = list.state === "ready" ? list.rows.slice(0, limit) : [];
  const max = Math.max(...rows.map((r) => r.usd), 1);
  return (
    <button type="button" className="eo-card eo-tile eo-rise" style={{ ["--i" as string]: i }} onClick={(e) => onOpen(kind, e.currentTarget)}>
      <div className="eo-row">
        <Icon icon={meta.icon} tone={meta.tone} />
        <div className="eo-sp">
          <div className="eo-eyebrow" role="heading" aria-level={3}>{t(meta.titleKey)}</div>
          <div className="eo-sub">{listSummary(list, t, usd)}</div>
        </div>
        <div className="eo-big eo-num">
          {list.state === "ready" ? <AnimatedNumber value={list.total} preset="currency" currency="USD" /> : "—"}
        </div>
        <Chevron />
      </div>
      {rows.length > 0 && (
        <div style={{ marginTop: "0.5rem" }}>
          {rows.map((r) => (
            <div className="eo-li" key={r.projectNo}>
              <div className="eo-sp">
                <b style={{ fontWeight: 600 }}>{r.label || "—"}</b>
                <span className="eo-sm">
                  {r.projectNo}
                  {r.days != null ? ` · ${t("ov.pending.docDays", { n: r.days })}` : ""}
                </span>
                {r.usd > 0 && (
                  <div className="eo-meter" data-tone={meta.tone ? undefined : "ink"}>
                    <i style={{ width: `${(r.usd / max) * 100}%` }} />
                  </div>
                )}
              </div>
              <div className="eo-amt">{r.usd > 0 ? usd(r.usd) : "—"}</div>
            </div>
          ))}
        </div>
      )}
    </button>
  );
}

/** Gemi bazında açık kalemler: üç listeyi sefere göre birleştirir. */
export function Vessels({
  rows,
  usd,
  onOpen,
  limit = 7,
}: {
  rows: VesselExposure[];
  usd: (v: number) => string;
  onOpen: (projectNo: string, from: HTMLElement) => void;
  limit?: number;
}) {
  const { t } = useLocale();
  if (rows.length === 0) return <p className="eo-sub" style={{ margin: "0.75rem 0 0" }}>{t("eo.vessels.empty")}</p>;
  const max = rows[0].totalUsd;
  return (
    <>
      <div className="eo-legend" style={{ margin: "0.5rem 0 0.25rem" }}>
        <span><i className="eo-dot" data-k="dem" />{t("ov.demurrage.tab.demurrage")}</span>
        <span><i className="eo-dot" data-k="det" />{t("ov.demurrage.tab.detention")}</span>
        <span><i className="eo-dot" data-k="pay" />{t("eo.vessels.pay")}</span>
      </div>
      {rows.slice(0, limit).map((v) => (
        <button type="button" className="eo-vx" key={v.projectNo} onClick={(e) => onOpen(v.projectNo, e.currentTarget)}>
          <div>
            <b style={{ fontWeight: 600 }}>{v.label || "—"}</b>
            <span className="eo-sm">{v.days != null ? t("eo.vessels.days", { n: v.days }) : v.projectNo}</span>
          </div>
          <div className="eo-stack" style={{ width: `${Math.max(6, (v.totalUsd / max) * 100)}%` }} aria-hidden="true">
            {v.demUsd > 0 && <i className="dem" style={{ flex: v.demUsd }} />}
            {v.detUsd > 0 && <i className="det" style={{ flex: v.detUsd }} />}
            {v.payUsd > 0 && <i className="pay" style={{ flex: v.payUsd }} />}
          </div>
          <div className="eo-row" style={{ gap: "0.375rem" }}>
            <span className="eo-amt">{usd(v.totalUsd)}</span>
            <Chevron />
          </div>
        </button>
      ))}
    </>
  );
}

const ASK_KEYS = ["eo.ask.budget", "eo.ask.pending", "eo.ask.detention"] as const;

/** TYRO bulguları: ekrandaki rakamlardan kural tabanlı; sorular TYRO Trader'a gider. */
export function Tyro({
  insights,
  count,
  syncLabel,
  limit,
  onOpen,
}: {
  insights: Insight[];
  count: number;
  syncLabel: string | null;
  limit: number;
  onOpen: (target: InsightTarget) => void;
}) {
  const { t } = useLocale();
  const ask = (key: string) => {
    setPendingAsk({ question: t(key), agent: "tyro trader" });
    requestOpenChat({ focusComposer: true });
  };
  return (
    <div className="eo-tyro">
      <div className="eo-row" style={{ marginBottom: "0.25rem" }}>
        <Icon icon={SparklesIcon} tone="ai" />
        <b className="name">TYRO</b>
        <span className="eo-sub">
          {t("eo.tyro.scanned", { n: count })}
          {syncLabel ? ` · ${syncLabel}` : ""}
        </span>
      </div>
      {insights.length === 0 && <p className="eo-sub" style={{ margin: "0.75rem 0" }}>{t("eo.tyro.empty")}</p>}
      {insights.slice(0, limit).map((x) => (
        <button type="button" className="eo-ins" key={x.id} onClick={() => onOpen(x.target)}>
          <i className="mk" data-tone={x.tone} />
          <div className="eo-sp">
            <b>{t(x.title.key, x.title.vars)}</b>
            <p>{x.body.map((b) => t(b.key, b.vars)).join(" ")}</p>
          </div>
          <span className="eo-chip eo-num" data-tone={x.tone === "good" ? undefined : x.tone}>{x.chip}</span>
          <Chevron />
        </button>
      ))}
      <div className="eo-ask">
        {ASK_KEYS.map((k) => (
          <button type="button" key={k} onClick={() => ask(k)}>{t(k)}</button>
        ))}
      </div>
      <p className="eo-sm" style={{ marginTop: "0.5rem" }}>{t("eo.tyro.note")}</p>
    </div>
  );
}
