import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import FullScreenIcon from "@hugeicons/core-free-icons/FullScreenIcon";
import Layers01Icon from "@hugeicons/core-free-icons/Layers01Icon";
import MapsIcon from "@hugeicons/core-free-icons/MapsIcon";
import MinimizeScreenIcon from "@hugeicons/core-free-icons/MinimizeScreenIcon";
import Radar01Icon from "@hugeicons/core-free-icons/Radar01Icon";
import { MirrorFreshness } from "@/freight/components/common/MirrorFreshness";
import { VesselSourceToggle } from "@/freight/components/projects/VesselSourceToggle";
import { AdvancedFilter } from "@/freight/components/filters/AdvancedFilter";
import { MultiSelectCombobox } from "@/freight/components/ui/multi-select-combobox";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { useEvoLocale } from "./strings";
import type { VesselOps } from "./useVesselOps";
import type { Presentation } from "./usePresentation";
import type { EvoView } from "./view";

const VIEWS: { id: EvoView; icon: typeof Radar01Icon }[] = [
  { id: "watch", icon: Radar01Icon },
  { id: "map", icon: MapsIcon },
];

/** Kullanıcının yerel saati ve şehri (saat dilimi adından); beş saniyede bir tazelenir. */
function useLocalClock(locale: string) {
  const tz = React.useMemo(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC", []);
  const fmt = React.useMemo(
    () => new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-GB", { hour: "2-digit", minute: "2-digit", timeZone: tz }),
    [locale, tz],
  );
  const [time, setTime] = React.useState(() => fmt.format(new Date()));
  React.useEffect(() => {
    const tick = () => setTime(fmt.format(new Date()));
    tick();
    const id = setInterval(tick, 5000);
    return () => clearInterval(id);
  }, [fmt]);
  return { time, city: tz.split("/").pop()!.replace(/_/g, " ") };
}

/** Sayfa dar mı (kabın genişliği, pencere değil: sohbet paneli açılınca da daralır). */
function useNarrow(target: React.RefObject<HTMLElement | null>, px: number) {
  const [narrow, setNarrow] = React.useState(false);
  React.useEffect(() => {
    const el = target.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setNarrow(el.clientWidth < px));
    ro.observe(el);
    return () => ro.disconnect();
  }, [target, px]);
  return narrow;
}

/**
 * Başlık: ad ve canlı işareti (yanında kullanıcının yerel saati), sağda tazelik ve yenileme,
 * segment, gelişmiş süzgeç, sunum ve görünüm seçici. Üç görünümde aynıdır; görünüm değişince
 * başlık ve özet kartı yerinden oynamaz.
 */
export function EvoHeader({
  ops,
  view,
  onView,
  root,
  pres,
}: {
  ops: VesselOps;
  view: EvoView;
  onView: (v: EvoView) => void;
  root: React.RefObject<HTMLElement | null>;
  pres: Presentation;
}) {
  const { t, locale } = useEvoLocale();
  // Dar başlıkta tazelik kısa yazılır (bayatsa yalnız yaş, tazeyse yalnız saat); tam damga ipucunda.
  const narrow = useNarrow(root, 960);
  const accent = useBrandAccent();
  const clock = useLocalClock(locale);
  const { filters, setFilters } = ops;
  return (
    <header className="evo-head">
      <div className="evo-title">
        <div className="evo-title-row">
          <h1>{t("nav.vessels")}</h1>
          {ops.blank ? (
            <span className="evo-live" data-blank="" role="status">
              {t("evo.blank")}
            </span>
          ) : (
            <span className="evo-live" role="status" aria-label={t("evo.liveAria", clock)} title={t("evo.liveAria", clock)}>
              <span className="on">
                <i aria-hidden="true" />
                {t("evo.live")}
              </span>
              <span className="vr" aria-hidden="true" />
              <b>{clock.time}</b>
              <span className="city">{clock.city}</span>
            </span>
          )}
        </div>
        {/* Etiket önce, sayı sonra ve kalın: sayıdan bağımsız kalıp, rakam göz atınca okunur. */}
        <p className="evo-subline">
          <span>
            {t("evo.sub.voyages")} <b className="num">{ops.voyages.length}</b>
          </span>
          <span>
            {t("evo.sub.segments")} <b className="num">{ops.segments}</b>
          </span>
        </p>
      </div>
      <div className="evo-actions">
        {/* Çark ayna bitince durur ("Veri güncellendi"); demuraj ve detention faturaları arkada
            güncellenmeye devam eder (~12 sn) — onları beklemek düğmeyi bildirimden sonra da döndürüyordu. */}
        <MirrorFreshness className="evo-fresh" compact={narrow} onAlsoRefresh={ops.refreshExposure} />
        <VesselSourceToggle variant="evo" />
        <div className="evo-seg-chip">
          <MultiSelectCombobox
            options={ops.segmentOptions}
            selected={filters.segments}
            onChange={(next) => setFilters({ ...filters, segments: next })}
            placeholder={t("evo.allSegments")}
            searchPlaceholder={t("proj.list.segmentSearch")}
            accent={accent}
            compact
            leadingIcon={<HugeiconsIcon icon={Layers01Icon} size={16} strokeWidth={1.8} aria-hidden />}
            triggerClassName="evo-chip"
          />
        </div>
        <AdvancedFilter
          projects={ops.scoped}
          filters={filters}
          onChange={setFilters}
          shipPlanDefault
          periodDefault="all"
          resultCount={ops.voyages.length}
          totalCount={ops.scoped.length}
          iconOnly
          className="evo-filter"
        />
        {pres.supported && (
          <button
            type="button"
            className="evo-btn"
            onClick={pres.toggle}
            aria-pressed={pres.on}
            aria-label={pres.on ? t("evo.presentationExit") : t("evo.presentation")}
            title={pres.on ? t("evo.presentationExit") : t("evo.presentation")}
          >
            <HugeiconsIcon icon={pres.on ? MinimizeScreenIcon : FullScreenIcon} size={16} strokeWidth={1.8} />
            <span data-lb="">{pres.on ? t("evo.presentationExit") : t("evo.presentation")}</span>
          </button>
        )}
        <div className="evo-seg" role="group" aria-label={t("evo.view.aria")}>
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              aria-label={t(`evo.view.${v.id}`)}
              title={t(`evo.view.${v.id}`)}
              onClick={() => onView(v.id)}
            >
              <HugeiconsIcon icon={v.icon} size={16} strokeWidth={1.8} />
              <span data-lb="">{t(`evo.view.${v.id}`)}</span>
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
