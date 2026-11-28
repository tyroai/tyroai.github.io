import { HugeiconsIcon } from "@hugeicons/react";
import AnchorIcon from "@hugeicons/core-free-icons/AnchorIcon";
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon";
import FerryBoatIcon from "@hugeicons/core-free-icons/FerryBoatIcon";
import { RichTooltip } from "@/freight/components/common/RichTooltip";
import { day, dayY, tons, usePct, useVoyageName } from "./fmt";
import { daysBetween, STEP_LABELS, stepNow, type Voyage } from "./model";
import { useEvoLocale } from "./strings";
import { useVoyageDistance } from "./useVoyageDistance";

/** "3 gün önce", "bugün", "12 gün sonra": tarihin bugüne uzaklığı. */
function useRel() {
  const { t } = useEvoLocale();
  return (iso: string | null, today: string) => {
    if (!iso) return t("evo.ms.noDate");
    const n = daysBetween(today, iso);
    return n === 0 ? t("evo.today") : n < 0 ? t("evo.ms.ago", { n: -n }) : t("evo.ms.in", { n });
  };
}

/** ETA'ya kalan ya da ETA'dan geçen gün; tahliye bittiyse varış. */
function useEtaText() {
  const { t } = useEvoLocale();
  return (v: Voyage, today: string) => {
    if (v.dates[8]) return t("evo.route.done");
    if (!v.eta) return null;
    const n = daysBetween(today, v.eta);
    return n > 0 ? t("evo.route.eta", { n }) : n === 0 ? t("evo.route.etaToday") : t("evo.route.late", { n: -n });
  };
}

/**
 * Rota şeridi: iki liman, gidilen (dolu) ve kalan (kesik) yol, geminin yeri ve altında gidilen ve
 * kalan deniz mili. Mesafe haritadaki çizgiden (`useVoyageDistance`); gemi işareti bilgi balonu açar.
 */
export function RouteStrip({ v, today }: { v: Voyage; today: string }) {
  const { t } = useEvoLocale();
  const pct = usePct();
  const name = useVoyageName();
  const etaText = useEtaText();
  const dist = useVoyageDistance(v);
  const p = Math.round(v.progress * 100);
  const nm = (x: number) => t(dist?.sea ? "evo.route.nm" : "evo.route.nmApprox", { v: tons(x) });
  const eta = etaText(v, today);
  const rows = [
    { label: t("evo.route.progress"), value: pct(p) },
    ...(dist
      ? [
          { label: t("evo.route.sailed"), value: nm(dist.doneNm) },
          { label: t("evo.route.toGo"), value: nm(dist.leftNm) },
          { label: t("evo.route.total"), value: nm(dist.totalNm) },
        ]
      : []),
    ...(v.eta ? [{ label: "ETA", value: dayY(v.eta) }] : []),
  ];
  return (
    <div className="evo-route">
      <div className="evo-route-ports">
        <div className="evo-port">
          <b title={v.from}>{v.from}</b>
          <span>{[v.fromCountry, v.dates[4] ? t("evo.det.bl", { date: day(v.dates[4]) }) : ""].filter(Boolean).join(" · ")}</span>
        </div>
        <div className="evo-port" data-r="">
          <b title={v.to}>{v.to}</b>
          <span>{[v.toCountry, v.eta ? t("evo.det.eta", { date: day(v.eta) }) : ""].filter(Boolean).join(" · ")}</span>
        </div>
      </div>
      <div className="evo-track" style={{ ["--p" as string]: `${p}%` }}>
        <i className="pin" aria-hidden="true" />
        <span className="done" aria-hidden="true" />
        <i className="pin" data-end="" aria-hidden="true" />
        <RichTooltip icon={FerryBoatIcon} title={name(v)} lead={`${v.from} → ${v.to}`} rows={rows} side="top" align="center" width={260} delayDuration={120}>
          <button type="button" className="ship" aria-label={t("evo.det.progress", { pct: pct(p) })}>
            <HugeiconsIcon icon={FerryBoatIcon} size={14} strokeWidth={1.9} />
          </button>
        </RichTooltip>
      </div>
      <div className="evo-route-stats num">
        <span>{dist ? t("evo.route.sailedShort", { v: nm(dist.doneNm) }) : t("evo.route.calc")}</span>
        <b>{pct(p)}</b>
        <span>{[dist ? t("evo.route.leftShort", { v: nm(dist.leftNm) }) : null, eta].filter(Boolean).join(" · ")}</span>
      </div>
    </div>
  );
}

/** Kısa ilerleme satırı (İzleme'deki seçili sefer kartı): çubuk, yüzde, kalan mil ve ETA durumu. */
export function RouteProgress({ v, today }: { v: Voyage; today: string }) {
  const { t } = useEvoLocale();
  const pct = usePct();
  const etaText = useEtaText();
  const dist = useVoyageDistance(v);
  const p = Math.round(v.progress * 100);
  const left = dist ? t("evo.route.leftShort", { v: t(dist.sea ? "evo.route.nm" : "evo.route.nmApprox", { v: tons(dist.leftNm) }) }) : null;
  return (
    <div className="evo-rprog">
      <div className="evo-prog" role="img" aria-label={t("evo.det.progress", { pct: pct(p) })}>
        <i style={{ width: `${p}%`, background: `var(--evo-s-${v.stage})` }} />
      </div>
      <span className="num">
        <b>{pct(p)}</b>
        {[left, etaText(v, today)].filter(Boolean).map((x) => ` · ${x}`)}
      </span>
    </div>
  );
}

/**
 * Dokuz kilometre taşı: her taş odaklanır ve üstüne gelince adı, tarihi, bugüne uzaklığı ve durumu
 * açılır. Dar yerde ad yalnız ilk, son ve şu anki taşta yazar; altındaki satır son adımı söyler.
 */
export function Milestones({ v, today }: { v: Voyage; today: string }) {
  const { t } = useEvoLocale();
  const rel = useRel();
  const k = stepNow(v, today);
  const next = STEP_LABELS[k + 1];
  return (
    <div className="evo-msbox">
      <div className="evo-miles" role="list" aria-label={t("evo.det.milestones")}>
        {STEP_LABELS.map((s, i) => {
          const state = i < k ? "done" : i === k ? "now" : "wait";
          return (
            <RichTooltip
              key={s}
              icon={i < 5 ? AnchorIcon : Calendar03Icon}
              title={`${s} · ${t(`evo.ms.${s}`)}`}
              rows={[
                { label: t("evo.ms.date"), value: v.dates[i] ? dayY(v.dates[i]) : t("evo.ms.noDate") },
                { label: t("evo.ms.when"), value: rel(v.dates[i], today) },
                { label: t("evo.ms.state"), value: t(`evo.ms.st.${state}`) },
              ]}
              side="top"
              align="center"
              width={260}
              delayDuration={120}
            >
              <div className="evo-ms" role="listitem" tabIndex={0} data-d={i <= k || undefined} data-now={i === k || undefined}>
                <i />
                <b>{s}</b>
                <span className="num">{day(v.dates[i])}</span>
              </div>
            </RichTooltip>
          );
        })}
      </div>
      <p className="evo-ms-now">
        {k >= 0 ? (
          <>
            <b>{STEP_LABELS[k]}</b> {t(`evo.ms.${STEP_LABELS[k]}`)} · <span className="num">{dayY(v.dates[k])}</span>
          </>
        ) : (
          t("evo.ms.none")
        )}
        {next && (
          <span className="evo-mut">
            {" "}
            → {v.dates[k + 1] ? t("evo.ms.next", { step: next, when: rel(v.dates[k + 1], today) }) : t("evo.ms.nextOpen", { step: next })}
          </span>
        )}
      </p>
    </div>
  );
}
