import { useNavigate } from "react-router-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { EntityRowsTable } from "@/freight/components/data-management/EntityRowsTable";
import { StatusPill } from "@/freight/components/data-management/StatusPill";
import {
  DETAIL_ORDER,
  DETAIL_TABS,
  detailEmpty,
  type ChildTabKey,
  type DetailSource,
} from "@/freight/components/data-management/detailTabs";
import { cellText } from "@/freight/lib/dataverse/cellFormat";
import { getFieldLabel } from "@/freight/lib/dataverse/fieldLabels";
import { vesselRoute } from "@/freight/routes";
import { projId, statusLabel, type Row } from "./model";
import { usePjsLocale } from "./strings";

const NO_NUMBERS: ReadonlySet<string> = new Set();

/** Künyedeki alanlar: iki satır, dört kolon; ilk kolon başlığın sol kenarına oturur. */
const FACTS = [
  "mserp_tryprojectsegment",
  "mserp_executionperiod",
  "mserp_contractdate",
  "mserp_projgroupid",
  "mserp_maintraderid",
  "mserp_traderid",
  "mserp_dlvterm",
  "mserp_currencycode",
] as const;

/**
 * Seçili projenin çekmecesi: kimlik, künye, altı veri kümesi. Modal değil: tablo tıklanabilir
 * kalır, başka satıra basınca çekmece o projeye geçer; odak tabloda kaldığı için ↑ ↓ çalışır.
 * Esc ve çarpı kapatır (seçimi kaldırır). Sayaç ve boş durum eski alt panelle aynı kuraldan
 * (`detailTabs`): yolda bekleme işareti, satır yoksa 0.
 */
export function ProjectSheet({
  project,
  tab,
  onTab,
  sources,
  onClose,
}: {
  project: Row | null;
  tab: ChildTabKey;
  onTab: (k: ChildTabKey) => void;
  sources: Record<ChildTabKey, DetailSource>;
  onClose: () => void;
}) {
  const { t, locale } = usePjsLocale();
  const navigate = useNavigate();
  const no = project ? projId(project) : "";
  const name = project ? String(project["mserp_projname"] ?? "") : "";
  const status = project ? statusLabel(project) : "";
  const cfg = DETAIL_TABS[tab];
  const src = sources[tab];
  const empty = detailEmpty(tab, src);
  return (
    <Sheet open={project !== null} modal={false} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        side="right"
        className="evo-sheet pjs-sheet"
        showCloseButton={false}
        onInteractOutside={(e) => e.preventDefault()}
        onOpenAutoFocus={(e) => e.preventDefault()}
        // Kapanınca odak tabloya döner (sayfa gövdesine düşmesin); ↑ ↓ ile gezmeye devam edilir.
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          document.querySelector<HTMLElement>(".pjs-scroll")?.focus();
        }}
      >
        <SheetTitle className="evo-sr">{name || no}</SheetTitle>
        <SheetDescription className="evo-sr">{no}</SheetDescription>
        {project && (
          <>
            <header className="pjs-sh-head">
              <div className="pjs-sh-top">
                <span className="no">{no}</span>
                {status && <StatusPill label={status} />}
                <span className="sp" />
                <button
                  type="button"
                  className="evo-btn pjs-open"
                  aria-label={t("dm.detail.openVessel")}
                  title={t("dm.detail.openVessel")}
                  onClick={() => navigate(vesselRoute(no))}
                >
                  <span data-lb="">{t("dm.detail.openVessel")}</span>
                  <HugeiconsIcon icon={ArrowUpRight01Icon} size={14} strokeWidth={2} aria-hidden />
                </button>
                <SheetClose asChild>
                  <button type="button" className="evo-btn" data-icon="" aria-label={t("pjs.sheet.close")} title={t("pjs.sheet.close")}>
                    <HugeiconsIcon icon={Cancel01Icon} size={16} strokeWidth={1.8} />
                  </button>
                </SheetClose>
              </div>
              <h2 className="pjs-sh-name">{name}</h2>
              <dl className="pjs-facts">
                {FACTS.map((f) => {
                  const v = cellText(project, f, NO_NUMBERS);
                  return (
                    <div key={f}>
                      <dt>{getFieldLabel(f, locale)}</dt>
                      <dd title={v}>{v || "—"}</dd>
                    </div>
                  );
                })}
              </dl>
            </header>
            <div className="pjs-sh-tabs" role="tablist" aria-label={t("pjs.sheet.tabs")}>
              {DETAIL_ORDER.map((k) => {
                const s = sources[k];
                return (
                  <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => onTab(k)}>
                    {t(`pjs.tab.${k}`)}
                    {s.pending ? (
                      <span className="pjs-spin" role="status" aria-label={t("pjs.sheet.loading")} />
                    ) : (
                      <span className="pjs-cnt" data-zero={s.rows.length === 0 || undefined}>
                        {s.rows.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
            <div className="pjs-sh-body" role="tabpanel">
              <EntityRowsTable
                key={`${no}:${tab}`}
                rows={src.rows}
                columnOrderId={cfg.columnOrderId}
                columns={cfg.columns}
                priorityColumns={cfg.priorityColumns}
                hideColumns={cfg.hideColumns}
                numberColumns={cfg.numberColumns}
                loading={src.pending}
                emptyText={empty.error ? `${t(empty.key)} ${empty.error}` : t(empty.key)}
                fill
              />
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
