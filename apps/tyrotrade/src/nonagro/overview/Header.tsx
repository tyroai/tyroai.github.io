import { useIsMobile } from "@/hooks/use-mobile";
import AnchorIcon from "@hugeicons/core-free-icons/AnchorIcon";
import ContainerIcon from "@hugeicons/core-free-icons/ContainerIcon";
import Route01Icon from "@hugeicons/core-free-icons/Route01Icon";
import { MirrorFreshness } from "@/freight/components/common/MirrorFreshness";
import { PipelineCountTooltip } from "@/freight/components/dashboard/PipelineCountTooltip";
import { PnlPresentationButton } from "@/freight/components/dashboard/PnlPresentationButton";
import type { EmOverviewModel } from "@/freight/hooks/useEmOverview";
import { PeriodPicker } from "./PeriodPicker";
import { useEoLocale as useLocale } from "./strings";

/** Dönem ve sefer durumu cümlesi; sayılar E.M Bakış'taki balonlarla açılır. */
export function Summary({ vm }: { vm: EmOverviewModel }) {
  const { t, locale } = useLocale();
  const { periodScope, totalProjects, inTransit, loading, atDischarge, pipelineLists } = vm;
  const counts = [
    { n: inTransit, label: t("dash.greeting.inTransit"), icon: Route01Icon, list: pipelineLists.inTransit },
    { n: loading, label: t("dash.greeting.loading"), icon: ContainerIcon, list: pipelineLists.loading },
    { n: atDischarge, label: t("dash.greeting.atDischarge"), icon: AnchorIcon, list: pipelineLists.atDischarge },
  ].filter((c) => c.n > 0);
  return (
    <span>
      <b style={{ color: "var(--foreground)" }}>{periodScope.label}</b> {periodScope.preposition}{" "}
      <b style={{ color: "var(--foreground)" }}>
        {totalProjects} {t("dash.greeting.projectsTracked")}
      </b>{" "}
      {t("dash.greeting.tracking")}
      {counts.map((c) => (
        <span key={c.label}>
          {" · "}
          <PipelineCountTooltip count={c.n} label={c.label} icon={c.icon} projects={c.list} locale={locale} t={t} />
        </span>
      ))}
    </span>
  );
}

/**
 * Durum şeridi (Widget görünümünün karşılaması): projelerin aşaması bir şerit ve dört rakamla. Her
 * rakamın sağında aşamanın noktası ve adı durur; aşama rakamları E.M Bakış'taki proje balonunu açar.
 */
export function Stages({ vm }: { vm: EmOverviewModel }) {
  const { t, locale } = useLocale();
  const { totalProjects, inTransit, loading, atDischarge, pipelineLists } = vm;
  const cap = (s: string) => s.charAt(0).toLocaleUpperCase(locale) + s.slice(1);
  const stages = [
    { k: "1", n: inTransit, label: t("dash.greeting.inTransit"), icon: Route01Icon, list: pipelineLists.inTransit },
    { k: "2", n: loading, label: t("dash.greeting.loading"), icon: ContainerIcon, list: pipelineLists.loading },
    { k: "3", n: atDischarge, label: t("dash.greeting.atDischarge"), icon: AnchorIcon, list: pipelineLists.atDischarge },
  ];
  const rest = Math.max(totalProjects - stages.reduce((s, x) => s + x.n, 0), 0);
  return (
    <div className="eo-stages">
      <div className="eo-stage-track" aria-hidden="true">
        {stages.map((s) => s.n > 0 && <i key={s.k} data-k={s.k} style={{ flex: s.n }} />)}
        {rest > 0 && <i style={{ flex: rest }} />}
      </div>
      <div className="eo-stage-row">
        {stages.map((s) => {
          const body = (
            <>
              <b className="eo-num">{s.n}</b>
              <i className="eo-dot" data-k={s.k} aria-hidden="true" />
              <span>{cap(s.label)}</span>
            </>
          );
          return s.n > 0 ? (
            <PipelineCountTooltip key={s.k} count={s.n} label={s.label} icon={s.icon} projects={s.list} locale={locale} t={t} className="eo-stage">
              {body}
            </PipelineCountTooltip>
          ) : (
            <div key={s.k} className="eo-stage">{body}</div>
          );
        })}
        <div className="eo-stage">
          <b className="eo-num">{totalProjects}</b>
          <i className="eo-dot" aria-hidden="true" />
          <span>{t("eo.stage.tracked")}</span>
        </div>
      </div>
    </div>
  );
}

/**
 * Tazelik, dönem ve sunum: üçü aynı ölçüde hap (`.eo-ctl`). Tazelik ve sunum E.M Bakış'ın kendi
 * bileşenleridir, yalnız kabukları bu sayfanın düğme dilini giyer.
 */
export function Controls({ vm }: { vm: EmOverviewModel }) {
  // Telefonda tazelik yalnız "Yenile" düğmesi (damga ipucunda ve düğmenin adında), sunum adıyla yazar:
  // ikon tek başına ne işe yaradığını söylemiyordu. Çok dar ekranda Yenile ikona iner, satır sarmaz.
  const isMobile = useIsMobile();
  return (
    <div className="eo-ctl">
      <MirrorFreshness
        buttonOnly={isMobile}
        onAlsoRefresh={vm.handleRealizedRefresh}
        alsoBusy={vm.rollup.isFetching || vm.realizedMonthly.isFetching}
      />
      <PeriodPicker vm={vm} />
      <PnlPresentationButton pageFy={vm.selectedFy.label} labeled />
    </div>
  );
}
