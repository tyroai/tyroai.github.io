import * as React from "react";
import { useVesselsLive } from "@/nonagro/surface";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight02Icon from "@hugeicons/core-free-icons/ArrowRight02Icon";
import PlayIcon from "@hugeicons/core-free-icons/PlayIcon";
import { day, dayY, tons, usdM, usePct, useReasonText, useVoyageName } from "./fmt";
import { ATTENTION_SCORE, PROGRESS_ORDER, type Lens, type Ranked, type Stage } from "./model";
import { Shape } from "./parts";
import { useEvoLocale } from "./strings";
import { brief, watchNote, type FleetSummary } from "./fleet";
import type { ExposureState } from "./useVesselOps";

const BrandOrb = React.lazy(async () => {
  const mod = await import("@/components/brand/BrandOrb");
  return { default: mod.BrandOrb as React.ComponentType<{ surface: string; state: string; size: number }> };
});

/** Bin tonu kısa yazar: 123k t, 4.5k t. */
function kt(t: number): string {
  return t >= 1e4 ? `${Math.round(t / 1e3)}k t` : t >= 1e3 ? `${(t / 1e3).toFixed(1)}k t` : `${tons(t)} t`;
}

/**
 * Özet kartı (Fixed Costs'taki tempo şeridinin sefer karşılığı): yoldaki tonaj, aşamaların tonaj
 * payı ve plana göre bugüne kadar yüklenmiş olması gereken pay; sağda dört gösterge. Efsane maddesi
 * aşama süzgeci, gösterge mercektir. Üç görünümde aynı yerde durur.
 */
export function EvoSummary({
  s,
  stage,
  lens,
  onStage,
  onLens,
  exposureState,
}: {
  s: FleetSummary;
  stage: Stage | null;
  lens: Lens | null;
  onStage: (s: Stage) => void;
  onLens: (l: Lens) => void;
  exposureState: ExposureState;
}) {
  const { t } = useEvoLocale();
  const pct = usePct();
  const voyageName = useVoyageName();
  const due = s.duePct;
  const edge = due < 14 ? "start" : due > 86 ? "end" : undefined;
  const mini = (id: Lens, label: string, value: React.ReactNode, sub: string, tone: string, hint: string) => (
    <button type="button" aria-pressed={lens === id} title={hint} onClick={() => onLens(id)}>
      <dt>
        {label}
        <HugeiconsIcon icon={ArrowRight02Icon} size={12} strokeWidth={2} aria-hidden />
      </dt>
      <dd className={`num ${tone}`}>
        {value}
        <small>{sub}</small>
      </dd>
    </button>
  );
  const exp = s.exposure;
  return (
    <section className="evo-card evo-sum" aria-label={t("evo.sum.aria")}>
      <div>
        <div className="evo-label">{t("evo.sum.label")}</div>
        <div className="evo-big num">
          {tons(s.afloatTons)} t <small>{t("evo.sum.of", { tons: tons(s.tons), n: s.count })}</small>
        </div>
        {/* Dolma sahnesi yalnız ilk çizimde oynar: süzgeç değişince öznitelik aynı kaldığı için yeniden başlamaz. */}
        <div className="evo-pace" data-anim="">
          <div className="fill" aria-hidden="true" data-filtered={stage ? "" : undefined}>
            {PROGRESS_ORDER.filter((id) => id !== "tbn").map((id) => (
              <i
                key={id}
                data-on={stage === id || undefined}
                style={{ width: `${s.tons ? (s.parts[id].tons / s.tons) * 100 : 0}%`, background: `var(--evo-s-${id})` }}
              />
            ))}
          </div>
          {s.tons > 0 && (
            <u data-edge={edge} style={{ left: `${due}%` }} title={t("evo.sum.planTitle")}>
              <span>{t("evo.sum.plan", { pct: pct(due) })}</span>
            </u>
          )}
        </div>
        <div className="evo-legend" role="group" aria-label={t("evo.stage.aria")}>
          {PROGRESS_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={stage === id}
              aria-label={t("evo.stage.item", { stage: t(`evo.stage.${id}`), n: s.parts[id].n, tons: tons(s.parts[id].tons) })}
              title={t("evo.stage.item", { stage: t(`evo.stage.${id}`), n: s.parts[id].n, tons: tons(s.parts[id].tons) })}
              onClick={() => onStage(id)}
            >
              <Shape stage={id} />
              {t(`evo.stage.${id}`)} <b className="num">{kt(s.parts[id].tons)}</b>
            </button>
          ))}
        </div>
      </div>
      <dl className="evo-mini">
        {mini(
          "risk",
          t("evo.mini.attention"),
          s.attention.length,
          s.attention
            .slice(0, 2)
            .map((r) => voyageName(r.v))
            .join(" · ") || t("evo.mini.none"),
          s.attention.length > 0 ? "evo-neg" : "",
          t("evo.mini.attentionHint"),
        )}
        {mini(
          "arrivals",
          t("evo.mini.week"),
          s.week.length,
          s.week.map((v) => `${v.to} ${day(v.eta)}`).join(" · ") || t("evo.mini.none"),
          "",
          t("evo.mini.weekHint", { n: s.soon }),
        )}
        {mini(
          "exposure",
          t("evo.mini.exposure"),
          exp ? usdM(exp.totalUsd) : "—",
          exp
            ? exposureState === "ready"
              ? t("evo.mini.unpaid", { usd: usdM(exp.payUsd) })
              : t(exposureState === "error" ? "evo.det.failed" : "evo.det.loading")
            : t("evo.mini.untracked"),
          "",
          exp ? t("evo.mini.exposureHint", { dem: usdM(exp.demUsd), pay: usdM(exp.payUsd) }) : t("evo.mini.untrackedHint"),
        )}
        {mini(
          "pl",
          t("evo.mini.pl"),
          `${s.estPl > 0 ? "+" : ""}${usdM(s.estPl)}`,
          t("evo.mini.positive", { n: s.positive, total: s.count }),
          s.estPl < 0 ? "evo-neg" : s.estPl > 0 ? "evo-pos" : "",
          t("evo.mini.plHint"),
        )}
      </dl>
    </section>
  );
}

/**
 * TYRO notu: görünen seferlerden kuralla üretilir (dil modeli değil). "Brifing" en riskli üç seferi
 * nedenleriyle okur; ekran okuyucuya da duyurulur.
 */
export function EvoNote({ ranked, today, briefOn, onBrief }: { ranked: readonly Ranked[]; today: string; briefOn: boolean; onBrief: () => void }) {
  const { t, locale } = useEvoLocale();
  const live = useVesselsLive();
  const why = useReasonText();
  const voyageName = useVoyageName();
  const name = (r: Ranked) => voyageName(r.v);
  // Parantez içinde cümlenin ortasında: ilk harf küçülür (kısaltmayla başlıyorsa dokunulmaz).
  const low = (x: string) => (x.length > 1 && x[1] === x[1].toLocaleLowerCase(locale) ? x[0].toLocaleLowerCase(locale) + x.slice(1) : x);
  const reasons = (r: Ranked) => r.reasons.slice(0, 2).map(why).map(low).join(", ");
  const hot = ranked.filter((r) => r.score >= ATTENTION_SCORE).length;
  let body: React.ReactNode;
  if (briefOn) {
    body = (
      <>
        <b>{t("evo.brief.title", { date: dayY(today) })}</b>{" "}
        {brief(ranked)
          .map((x, i) => t("evo.brief.item", { i: i + 1, vessel: voyageName(x.v), why: x.reasons.map(why).join(" · ") || t("evo.reason.ok") }))
          .join(" ")}
      </>
    );
  } else {
    const n = watchNote(ranked, today);
    const text =
      n.kind === "empty"
        ? t(live ? "evo.note.empty" : "evo.blank")
        : n.kind === "calm"
          ? [t("evo.note.calm"), n.next ? t("evo.note.next", { vessel: voyageName(n.next), port: n.next.to, date: dayY(n.next.eta) }) : ""]
              .filter(Boolean)
              .join(" ")
          : [
              t("evo.note.lead", { vessel: name(n.lead), why: reasons(n.lead) }),
              hot > 1 ? t("evo.note.more", { n: hot }) : "",
              n.also.length === 2
                ? t("evo.note.also2", { a: name(n.also[0]), wa: reasons(n.also[0]), b: name(n.also[1]), wb: reasons(n.also[1]) })
                : n.also.length === 1
                  ? t("evo.note.also1", { a: name(n.also[0]), wa: reasons(n.also[0]) })
                  : "",
            ]
              .filter(Boolean)
              .join(" ");
    body = (
      <>
        <b>{t("evo.note.title")}</b> {text}
      </>
    );
  }
  return (
    <div className="evo-note">
      <span className="evo-orb" aria-hidden="true">
        <React.Suspense fallback={null}>
          <BrandOrb surface="chat" state="idle" size={24} />
        </React.Suspense>
      </span>
      <div aria-live="polite">{body}</div>
      <button type="button" className="evo-btn" aria-pressed={briefOn} onClick={onBrief} aria-keyshortcuts="B">
        <HugeiconsIcon icon={PlayIcon} size={14} strokeWidth={1.8} />
        {t("evo.brief")}
      </button>
    </div>
  );
}
