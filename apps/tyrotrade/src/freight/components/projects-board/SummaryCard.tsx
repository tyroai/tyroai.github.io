import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight02Icon from "@hugeicons/core-free-icons/ArrowRight02Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon";
import { cellText } from "@/freight/lib/dataverse/cellFormat";
import { projId, type Lens, type SegmentPart, type Summary } from "./model";
import { usePjsLocale } from "./strings";
import { segmentName, toneOf } from "./tone";

const BrandOrb = React.lazy(async () => {
  const mod = await import("@/components/brand/BrandOrb");
  return { default: mod.BrandOrb as React.ComponentType<{ surface: string; state: string; size: number }> };
});

const NO_NUMBERS: ReadonlySet<string> = new Set();

/**
 * Özet kartı (Vessel Ops'taki kartın proje karşılığı): açık proje sayısı, segment şeridi ve dört
 * gösterge. Şerit maddesi segment süzgeci, ilk üç gösterge mercektir; basınca tablo o projelere
 * iner. Dördüncüsü Alt projeler kümesini açar.
 */
export function PjsSummary({
  s,
  strip,
  seg,
  onSeg,
  lens,
  onLens,
  monthLabel,
  subCount,
  onSub,
}: {
  s: Summary;
  strip: readonly SegmentPart[];
  seg: string | null;
  onSeg: (key: string) => void;
  lens: Lens | null;
  onLens: (l: Lens) => void;
  monthLabel: string;
  subCount: number;
  onSub: () => void;
}) {
  const { t } = usePjsLocale();
  const name = (key: string) => segmentName(key, t);
  const mini = (id: Lens, label: string, value: number, sub: string, tone = "") => (
    <button type="button" aria-pressed={lens === id} title={t("pjs.mini.hint")} onClick={() => onLens(id)}>
      <dt>
        {label}
        <HugeiconsIcon icon={ArrowRight02Icon} size={12} strokeWidth={2} aria-hidden />
      </dt>
      <dd className={`num ${value > 0 ? tone : ""}`}>
        {value}
        <small>{sub}</small>
      </dd>
    </button>
  );
  const oldest = s.noShip
    .slice(0, 2)
    .map(projId)
    .join(" · ");
  return (
    <section className="evo-card evo-sum" aria-label={t("pjs.sum.aria")}>
      <div>
        <div className="evo-label">{t("pjs.sum.label")}</div>
        <div className="evo-big num">
          {s.open} <small>{t("pjs.sum.of", { n: s.total })}</small>
        </div>
        <div className="evo-pace" data-anim="">
          <div className="fill" aria-hidden="true" data-filtered={seg !== null ? "" : undefined}>
            {strip.map((p, i) => (
              <i key={p.key} data-on={seg === p.key || undefined} style={{ width: `${s.total ? (p.n / s.total) * 100 : 0}%`, background: toneOf(p.key, i) }} />
            ))}
          </div>
        </div>
        <div className="evo-legend" role="group" aria-label={t("pjs.seg.aria")}>
          {strip.map((p, i) => {
            const label = t("pjs.seg.item", { seg: name(p.key), n: p.n, open: p.open });
            return (
              <button key={p.key} type="button" aria-pressed={seg === p.key} aria-label={label} title={label} onClick={() => onSeg(p.key)}>
                <span className="pjs-dot" style={{ background: toneOf(p.key, i) }} aria-hidden="true" />
                {name(p.key)} <b className="num">{p.n}</b>
              </button>
            );
          })}
        </div>
      </div>
      <dl className="evo-mini">
        {mini("month", t("pjs.mini.month"), s.month, monthLabel)}
        {mini("noShip", t("pjs.mini.noShip"), s.noShip.length, oldest || t("pjs.mini.noShipSub"), "evo-warn")}
        {mini("closed", t("pjs.mini.closed"), s.closed, t("pjs.mini.closedSub"))}
        <button type="button" data-go="" title={t("pjs.mini.subSub")} onClick={onSub}>
          <dt>
            {t("pjs.mini.sub")}
            <HugeiconsIcon icon={ArrowRight02Icon} size={12} strokeWidth={2} aria-hidden />
          </dt>
          <dd className="num">
            {subCount}
            <small>{t("pjs.mini.subSub")}</small>
          </dd>
        </button>
      </dl>
    </section>
  );
}

/**
 * Proje notu: görünen projelerden kuralla üretilir (dil modeli değil). Gemi planı olmayan açık
 * proje varsa sayısını ve sözleşmesi en eski olanı söyler; "Göster" o merceği açar.
 */
export function PjsNote({ s, lens, onShow }: { s: Summary; lens: Lens | null; onShow: () => void }) {
  const { t } = usePjsLocale();
  const first = s.noShip[0];
  const body = first
    ? t("pjs.note.noShip", { n: s.noShip.length, no: projId(first), date: cellText(first, "mserp_contractdate", NO_NUMBERS) || "—" })
    : t("pjs.note.calm");
  return (
    <div className="evo-note">
      <span className="evo-orb" aria-hidden="true">
        <React.Suspense fallback={null}>
          <BrandOrb surface="chat" state="idle" size={24} />
        </React.Suspense>
      </span>
      <div aria-live="polite">
        <b>{t("pjs.note.title")}</b> {body}
      </div>
      {first && (
        <button type="button" className="evo-btn" aria-pressed={lens === "noShip"} onClick={onShow}>
          <HugeiconsIcon icon={lens === "noShip" ? Cancel01Icon : PlayIcon} size={14} strokeWidth={1.8} />
          {t(lens === "noShip" ? "pjs.lens.clear" : "pjs.note.show")}
        </button>
      )}
    </div>
  );
}
