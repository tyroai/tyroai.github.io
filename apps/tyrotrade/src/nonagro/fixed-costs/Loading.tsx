import * as React from "react";
import NumberFlow from "@number-flow/react";
import { motion, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { ArcSpinner } from "@/components/common/ArcSpinner";
import { REPORT_COMPANIES, type FetchProgress } from "@/freight/lib/dataverse/fixedCosts";
import { getNumberLocale } from "@/lib/numberLocale";
import { useEfcLocale } from "./strings";

/** Küre tembel yüklenir: yalnız saniyeler boyunca görünür, giriş paketine girmesin. */
const ThinkingOrb = React.lazy(() => import("thinking-orbs").then((m) => ({ default: m.ThinkingOrb })));

/**
 * Fazların çubuktaki payı. `fetchFixedCosts`in bildirdiği oranla aynı sınırlar: tarama 0-0,7,
 * cari eşleştirme 0,7-0,9, hazırlık 0,9-1. Oran değişirse bu sınırlar da değişir.
 */
const PHASES = [
  { id: "scan", from: 0, to: 0.7 },
  { id: "parties", from: 0.7, to: 0.9 },
  { id: "finalize", from: 0.9, to: 1 },
] as const;

function Segment({ value, from, to, wait }: { value: MotionValue<number>; from: number; to: number; wait: boolean }) {
  const width = useTransform(value, (v) => `${Math.min(1, Math.max(0, (v - from) / (to - from))) * 100}%`);
  return (
    <div className="efc-bar" data-wait={wait || undefined} style={{ flexGrow: to - from }}>
      <motion.i className="efc-bar-act" style={{ width }} />
    </div>
  );
}

/**
 * Yükleme kartı: tempo şeridinin duracağı yerde, aynı kabukta. Küre, yüzde ve üç fazlı çubuk gerçek
 * ilerlemeyi anlatır; ölçülmüş bir dilim yokken yüzde yazılmaz (belirsiz ilerleme "%0" değildir).
 */
export function EfcLoadingCard({ progress, from, to }: { progress: FetchProgress; from: string; to: string }) {
  const { t } = useEfcLocale();
  const reduceMotion = useReducedMotion();
  const ratio = Math.min(1, Math.max(0, progress.ratio));
  const indeterminate = progress.ratio <= 0 && progress.slicesDone === 0;

  // Dilim bitişleri kesikli gelir; çubuk yayla süzülür. Yeni bir yükleme başladıysa (oran küçüldü) zıplar.
  const spring = useSpring(0, { stiffness: 70, damping: 22 });
  const prev = React.useRef(0);
  React.useEffect(() => {
    const regressed = ratio < prev.current;
    prev.current = ratio;
    if (reduceMotion || regressed) spring.jump(ratio);
    else spring.set(ratio);
  }, [ratio, reduceMotion, spring]);

  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  const local = (iso: string) => new Date(`${iso}T00:00:00`);
  const dayFmt = new Intl.DateTimeFormat(getNumberLocale(), { day: "2-digit", month: "2-digit", year: "numeric" });
  const period = sameMonth
    ? new Intl.DateTimeFormat(getNumberLocale(), { month: "long", year: "numeric" }).format(local(from))
    : `${dayFmt.format(local(from))} – ${dayFmt.format(local(to))}`;
  const phaseLabel = t(`fc.load.${progress.phase}`);
  const active = PHASES.findIndex((p) => p.id === progress.phase);
  const num = (n: number) => new Intl.NumberFormat(getNumberLocale()).format(n);
  // Çubuğun üstündeki küçük satır: ölçülmüş dilim yokken kapsam, sonra canlı sayaç.
  const tally = indeterminate
    ? t("fc.load.scope.companies", { n: REPORT_COMPANIES.length })
    : [
        progress.phase === "scan" && progress.sliceCount > 1 && progress.slicesDone > 0
          ? t("fc.load.slice", { done: progress.slicesDone, total: progress.sliceCount })
          : null,
        t("fc.load.tally", { vouchers: num(progress.scannedVouchers), rows: num(progress.rows) }),
      ]
        .filter(Boolean)
        .join(" · ");

  // Yerleşim tempo şeridinin aynası: etiket, büyük rakam ve çubuk aynı yerde durur; yükleme bitince
  // kart yerinden oynamadan gerçek rakamlara döner. Küre sol kolonun sağ ucunda, çubuğun bittiği hizada.
  return (
    <section className="efc-card efc-pace efc-load" aria-busy="true">
      <div>
        <div className="efc-load-head">
          <div>
            <div className="efc-subline">{t("efc.load.title", { period })}</div>
            <div className="efc-big efc-num" data-plain="" aria-live="polite">
              {!indeterminate && (
                <NumberFlow
                  value={Math.round(ratio * 100) / 100}
                  locales={getNumberLocale()}
                  format={{ style: "percent", maximumFractionDigits: 0 }}
                />
              )}{" "}
              <small>{phaseLabel}</small>
            </div>
          </div>
          <span className="efc-load-orb" aria-hidden="true">
            <React.Suspense fallback={<ArcSpinner className="size-10" />}>
              <ThinkingOrb state="searching" size={64} theme="auto" aria-hidden="true" />
            </React.Suspense>
          </span>
        </div>
        <div className="efc-track">
          <span className="efc-load-now efc-num">{tally}</span>
          <div
            className="efc-phases"
            role="progressbar"
            aria-label={t("fc.load.aria")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={indeterminate ? undefined : Math.round(ratio * 100)}
          >
            {PHASES.map((p, i) => (
              <Segment key={p.id} value={spring} from={p.from} to={p.to} wait={indeterminate && i === 0} />
            ))}
          </div>
        </div>
        <div className="efc-phases efc-steps" aria-hidden="true">
          {PHASES.map((p, i) => (
            <span key={p.id} style={{ flexGrow: p.to - p.from }} data-s={i < active ? "done" : i === active ? "on" : undefined}>
              {t(`fc.load.step.${p.id}`)}
            </span>
          ))}
        </div>
      </div>
      <dl className="efc-mini" aria-hidden="true">
        {["efc.mini.overspend", "efc.mini.tx", "efc.mini.annual", "efc.mini.pace"].map((key, i) => (
          <div key={key}>
            <dt className="efc-k">{t(key)}</dt>
            <dd className="efc-sk" />
            {i === 3 && <dd className="efc-k">&nbsp;</dd>}
          </div>
        ))}
      </dl>
    </section>
  );
}

const WIDTHS = ["72%", "58%", "64%", "50%"];

/** Tablonun iskeleti: içerik gelene kadar satırların yerini tutar, ekran zıplamaz. */
export function EfcSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="efc-skrows" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i}>
          <span className="efc-sk" style={{ width: WIDTHS[i % WIDTHS.length] }} />
          <span className="efc-sk" />
          <span className="efc-sk" />
          <span className="efc-sk" />
          <span className="efc-sk" />
          <span className="efc-sk" />
        </div>
      ))}
    </div>
  );
}
