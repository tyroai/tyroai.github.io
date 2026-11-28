import type * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import LayoutTable01Icon from "@hugeicons/core-free-icons/LayoutTable01Icon";
import SidebarLeftIcon from "@hugeicons/core-free-icons/SidebarLeftIcon";
import SquareLock02Icon from "@hugeicons/core-free-icons/SquareLock02Icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { categoryLabel } from "@/freight/data/expenseCategoryLabels";
import { formatCurrency } from "@/freight/lib/format";
import type { PnlSummary } from "@/freight/lib/selectors/fixedCostsPnl";
import type { BudgetWindow } from "@/freight/lib/dataverse/budgetCosts";
import { getNumberLocale } from "@/lib/numberLocale";
import { Ledger } from "./Ledger";
import { ledgerNote } from "./model";
import { PaceCard } from "./PaceCard";
import { TyroSay } from "./parts";
import { Split } from "./Split";
import { useEfcLocale } from "./strings";
import type { EfcView } from "./view";
import "./efc.css";

/** Bugünün yerel tarihi (yyyy-MM-dd): "bugün" işareti kullanıcının takvimine göre durur. */
function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/**
 * Başlık: sayfa adı, kapsam çipi, görünüm seçici ve eylemler. Kapsam bir filtre değil, seçilemez;
 * merkezlerin adı çipe basınca okunur. `view` verilmezse seçici çizilmez (öteki sekmelerde tek görünüm var).
 */
export function EfcHeader({
  title,
  subline,
  centers,
  scopeKey = "energy",
  view,
  onView,
  actions,
}: {
  title: string;
  subline: string;
  centers: readonly string[] | null;
  /** Kapsam metni: tyroEnergy'nin merkezleri (`energy`) ya da Trade'de kişinin merkez yetkisi (`scope`). */
  scopeKey?: "energy" | "scope";
  view: EfcView | null;
  onView: (next: EfcView) => void;
  actions: React.ReactNode;
}) {
  const { t } = useEfcLocale();
  const views: { id: EfcView; icon: typeof LayoutTable01Icon }[] = [
    { id: "ledger", icon: LayoutTable01Icon },
    { id: "split", icon: SidebarLeftIcon },
  ];
  return (
    <header className="efc-head">
      <div className="efc-title">
        <h1>{title}</h1>
        <p className="efc-subline">{subline}</p>
      </div>
      {centers && (
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" className="efc-chip" aria-label={t("efc.scope.chip", { n: centers.length })}>
              <HugeiconsIcon icon={SquareLock02Icon} size={14} strokeWidth={1.8} />
              <span data-full="">{t("efc.scope.chip", { n: centers.length })}</span>
              <span data-short="">{centers.length}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" sideOffset={8} size="md">
            <p className="efc-scope-body">
              <b>{t(`access.fixedCosts.${scopeKey}.title`)}</b>{" "}
              {t(`access.fixedCosts.${scopeKey}.body`, { centers: centers.join(" · ") })}
            </p>
          </PopoverContent>
        </Popover>
      )}
      {view && (
        <div className="efc-seg" role="group" aria-label={t("efc.view.aria")}>
          {views.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              aria-label={t(`efc.view.${v.id}`)}
              title={t(`efc.view.${v.id}`)}
              onClick={() => onView(v.id)}
            >
              <HugeiconsIcon icon={v.icon} size={16} strokeWidth={1.8} />
            </button>
          ))}
        </div>
      )}
      <div className="efc-actions">{actions}</div>
    </header>
  );
}

/**
 * Araç satırı: sekmeler, dönem, arama ve sekmeye özgü anahtar. Parçaları sayfa verir (Trade
 * paneliyle aynı elemanlar); bu satır yalnız yerleştirir ve taslağın ölçülerini giydirir.
 */
export function EfcTools({
  tabs,
  date,
  search,
  match,
  emptyShown,
  onEmptyShown,
}: {
  tabs: React.ReactNode;
  date: React.ReactNode;
  /** Liste ve ayrıntı görünümünde arama sol kolonda durur; burada `null` gelir. */
  search: React.ReactNode;
  match: React.ReactNode;
  /** Boş merkezler anahtarı; `null` ise çizilmez (yalnız Bütçe vs Gerçekleşen'de anlamlı). */
  emptyShown: boolean | null;
  onEmptyShown: (next: boolean) => void;
}) {
  const { t } = useEfcLocale();
  return (
    <div className="efc-tools">
      <div className="efc-tabs">{tabs}</div>
      <div className="efc-date">{date}</div>
      {/* Arama yokken de kutu durur: masaüstünde sağdaki anahtarı kenara iter, telefonda satırı böler. */}
      <div className="efc-search">{search}</div>
      <span className="efc-match">{match}</span>
      {emptyShown !== null && (
        <button
          type="button"
          className="efc-chipbtn"
          aria-pressed={emptyShown}
          title={t("fc.pnl.showEmpty.hint")}
          onClick={() => onEmptyShown(!emptyShown)}
        >
          <span data-full="">{t(emptyShown ? "efc.empty.shown" : "efc.empty.hidden")}</span>
          <span data-short="">{t("fc.pnl.showEmpty")}</span>
        </button>
      )}
    </div>
  );
}

/** Defter görünümünün üstü: tempo şeridi ve TYRO notu. */
export function EfcLedgerTop({ summary, win }: { summary: PnlSummary; win: BudgetWindow }) {
  return (
    <>
      <PaceCard summary={summary} win={win} todayIso={todayIso()} />
      <TyroSay note={ledgerNote(summary, formatCurrency, categoryLabel)} />
    </>
  );
}

/**
 * Bütçe vs Gerçekleşen sekmesinin gövdesi: seçilen görünüm ve altındaki niteleme satırı. Hata,
 * "bütçe yok" ve boş sonuç ayrı durumlar olarak yazılır; süzülmüş liste süzüldüğünü söyler.
 */
export function EfcPnl({
  view,
  summary,
  win,
  error,
  onRetry,
  searchActive,
  overspentOnly,
  onClearOverspentOnly,
  onOpenInActual,
  search,
}: {
  view: EfcView;
  summary: PnlSummary;
  win: BudgetWindow;
  error: string | null;
  onRetry: () => void;
  searchActive: boolean;
  overspentOnly?: boolean;
  onClearOverspentOnly?: () => void;
  onOpenInActual?: (costCenter: string) => void;
  /** Liste ve ayrıntı görünümünde arama kutusu sol kolonda durur. */
  search: React.ReactNode;
}) {
  const { t } = useEfcLocale();
  const dateFmt = new Intl.DateTimeFormat(getNumberLocale(), { day: "2-digit", month: "2-digit", year: "numeric" });
  const day = (iso: string) => dateFmt.format(new Date(`${iso}T00:00:00`));
  const emptyText = t(overspentOnly ? "fc.pnl.overspentEmpty" : "fc.pnl.empty");
  const flagged = error || searchActive || overspentOnly || summary.budgetMissing;

  return (
    <>
      {flagged && (
        <div className="efc-flags">
          {error && (
            <span data-bad="">
              {t("fc.error")} {error}
            </span>
          )}
          {searchActive && <span>{t("fc.pnl.searchNote")}</span>}
          {overspentOnly && <span>· {t("fc.pnl.overspentOnly")}</span>}
          {summary.budgetMissing && <span data-bad="">· {t("fc.pnl.budgetMissing")}</span>}
          {error ? (
            <button type="button" className="efc-chipbtn" onClick={onRetry}>
              {t("fc.retry")}
            </button>
          ) : (
            overspentOnly &&
            onClearOverspentOnly && (
              <button type="button" className="efc-chipbtn" aria-pressed="true" onClick={onClearOverspentOnly}>
                {t("fc.pnl.overspentOnly.clear")}
              </button>
            )
          )}
        </div>
      )}
      {view === "split" ? (
        <Split
          summary={summary}
          win={win}
          todayIso={todayIso()}
          search={search}
          emptyText={emptyText}
          onOpenInActual={onOpenInActual}
        />
      ) : (
        <Ledger summary={summary} singleMonth={win.singleMonth} searchActive={searchActive} emptyText={emptyText} />
      )}
      <p className="efc-foot">
        {t("fc.pnl.window", { from: day(win.from), to: day(win.to) })} · {t("fc.pnl.mobileNote")}
      </p>
    </>
  );
}
