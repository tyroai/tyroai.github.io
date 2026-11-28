import * as React from "react";
import { useNavigate } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { EntityRowsTable } from "@/freight/components/data-management/EntityRowsTable";
import { TabStrip, type TabItem } from "@/freight/components/data-management/TabStrip";
import { getFormattedValue } from "@/freight/lib/dataverse/formatted";
import { StatusPill } from "@/freight/components/data-management/StatusPill";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import { vesselRoute } from "@/freight/routes";
import { useLocale } from "@/hooks/useLocale";
import {
  DETAIL_ORDER,
  DETAIL_TABS,
  detailEmpty,
  type ChildTabKey,
  type DetailSource,
} from "@/freight/components/data-management/detailTabs";

export type { ChildTabKey, DetailSource };

type Row = Record<string, unknown>;

interface ProjectDetailPanelProps {
  selectedProject: Row | null;
  tab: ChildTabKey;
  onTabChange: (tab: ChildTabKey) => void;
  sources: Record<ChildTabKey, DetailSource>;
  onClear: () => void;
  isMobile: boolean;
}

/**
 * Projeler sayfasının alt paneli: seçili projenin başlığı, alt veri
 * kümeleri ve tabloları.
 *
 * Üç durum birbirinden ayrı söylenir (bkz. "soramadık ≠ veri yok"): proje
 * seçilmedi ("—" ve yönlendirme), satırlar yolda (bekleme işareti ve
 * iskelet), satır yok (sayaç 0 ve boş durum metni).
 */
export function ProjectDetailPanel({
  selectedProject,
  tab,
  onTabChange,
  sources,
  onClear,
  isMobile,
}: ProjectDetailPanelProps) {
  const { t } = useLocale();
  const hasSel = selectedProject !== null;

  const tabs: TabItem[] = DETAIL_ORDER.map((key) => {
    const src = sources[key];
    return {
      key,
      label: t(DETAIL_TABS[key].label),
      count: hasSel && !src.pending ? src.rows.length : null,
      pending: hasSel && src.pending === true,
    };
  });

  const cfg = DETAIL_TABS[tab];
  const src = sources[tab];
  const empty = hasSel ? detailEmpty(tab, src) : null;
  const emptyText = !empty
    ? t("dm.empty.selectProject")
    : empty.error
      ? `${t(empty.key)} ${empty.error}`
      : t(empty.key);

  return (
    <GlassPanel tone="default" className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
      {isMobile && hasSel ? (
        <MobileBackBar label={String(selectedProject["mserp_projid"] ?? "")} onBack={onClear} />
      ) : (
        <DetailHeader project={selectedProject} onClear={onClear} />
      )}
      <div className="border-b border-foreground/[0.04] px-3 py-2">
        <TabStrip tabs={tabs} activeKey={tab} onChange={(k) => onTabChange(k as ChildTabKey)} />
      </div>
      {hasSel ? (
        <EntityRowsTable
          key={tab}
          rows={src.rows}
          columnOrderId={cfg.columnOrderId}
          columns={cfg.columns}
          priorityColumns={cfg.priorityColumns}
          hideColumns={cfg.hideColumns}
          numberColumns={cfg.numberColumns}
          loading={src.pending}
          emptyText={emptyText}
          fill
        />
      ) : (
        <SelectHint />
      )}
    </GlassPanel>
  );
}

/**
 * Seçili projenin kimliği: numara, durum, ad, Sefer Takibi bağlantısı ve
 * seçimi kaldırma. Eskiden tek ipucu küçük gri bir "Filtre: PRJ…" satırıydı.
 */
function DetailHeader({ project, onClear }: { project: Row | null; onClear: () => void }) {
  const { t } = useLocale();
  const accent = useBrandAccent();
  const navigate = useNavigate();
  if (!project) {
    return (
      <div className="flex min-h-12 items-center px-4 pt-2.5 text-[0.8125rem] font-medium text-muted-foreground">
        {t("dm.detail.none")}
      </div>
    );
  }
  const no = String(project["mserp_projid"] ?? "");
  const name = String(project["mserp_projname"] ?? "");
  const status = getFormattedValue(project, "mserp_status") ?? "";
  return (
    <div className="flex min-h-12 items-center gap-2.5 px-4 pt-2.5">
      <span className="shrink-0 text-[0.875rem] font-semibold tabular-nums">{no}</span>
      {status && <StatusPill label={status} className="shrink-0" />}
      <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-muted-foreground" title={name}>
        {name}
      </span>
      <button
        type="button"
        onClick={() => navigate(vesselRoute(no))}
        className="inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[0.78125rem] font-semibold transition-colors hover:bg-foreground/[0.05]"
        style={{ color: accent.solid }}
      >
        {t("dm.detail.openVessel")}
        <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-3.5" strokeWidth={2.2} />
      </button>
      <button
        type="button"
        onClick={onClear}
        aria-label={t("dm.detail.clear")}
        className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground"
      >
        <HugeiconsIcon icon={Cancel01Icon} className="size-4" strokeWidth={2} />
      </button>
    </div>
  );
}

/** Seçim yokken boş alan yerine sonraki adım: satır seç ya da ↑ ↓ ile gez. */
function SelectHint() {
  const { t } = useLocale();
  const kbd = "inline-grid h-5 min-w-5 place-items-center rounded-md bg-foreground/[0.06] px-1 text-[0.6875rem] font-semibold text-foreground/70";
  return (
    <div className="grid min-h-0 flex-1 place-items-center px-4 py-8 text-center text-[0.8125rem] text-muted-foreground">
      <span className="inline-flex flex-wrap items-center justify-center gap-1.5">
        {t("dm.detail.hint")}
        <kbd className={kbd}>↑</kbd>
        <kbd className={kbd}>↓</kbd>
      </span>
    </div>
  );
}

/**
 * Telefonda detay panelinin başındaki geri çubuğu: ana liste gizli olduğu
 * için hangi kaydın açık olduğunu ve listeye dönüşü söyleyen tek yer.
 */
function MobileBackBar({ label, onBack }: { label: string; onBack: () => void }) {
  const { t, locale } = useLocale();
  return (
    <button
      type="button"
      onClick={onBack}
      className="flex h-11 w-full shrink-0 items-center gap-2 border-b border-foreground/[0.06] px-3 text-left transition-colors active:bg-accent/60"
    >
      <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4 shrink-0 text-muted-foreground" strokeWidth={2} />
      <span lang={locale} className="text-[0.6875rem] uppercase tracking-wider text-muted-foreground">{t("dm.back")}</span>
      <span className="min-w-0 flex-1 truncate text-right text-[0.78125rem] font-semibold">{label}</span>
    </button>
  );
}
