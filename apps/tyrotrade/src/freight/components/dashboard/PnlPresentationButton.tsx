import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import PresentationBarChart02Icon from "@hugeicons/core-free-icons/PresentationBarChart02Icon";
import Download02Icon from "@hugeicons/core-free-icons/Download02Icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Segmented } from "@/freight/components/common/Segmented";
import { useResolvedBrandAccent } from "@/freight/hooks/useBrandAccent";
import { usePnlData } from "@/freight/lib/pnl/pnlStore";
import { guardBrand } from "@/freight/lib/export/brandInk";
import { readLightBrand } from "@/freight/lib/export/readBrand";
import { shortMonth } from "@/freight/lib/monthLabel";
import { getDateNameLocale } from "@/lib/numberLocale";
import { showResultToast } from "@/lib/refreshToast";
import { useAccess } from "@/hooks/useAccess";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";
import { useEmCard, usePnlSegmentScope } from "@/freight/hooks/useEmCard";

/**
 * E.M Bakış — "Sunum" düğmesi (2026-09-29, istek üzerine).
 *
 * Filtre düğmesinin SAĞINDA; dönem ve ay seçtirir, o ayın Bütçe ×
 * Gerçekleşen P&L sunumunu tek HTML dosyası olarak indirir (birleşik tablo +
 * segment sayfaları — `pnlPresentationExport.ts`).
 *
 * ⚠️ SEÇİLEBİLEN AY = İÇE AKTARILMIŞ SUNUM. Liste Dataverse'teki tablolardan
 * (`usePnlData().index`) gelir, yani yalnız sunumu içe aktarılmış aylar açıktır;
 * kalan aylar ÇİZİLİR ama kapalıdır — "Eylül nerede" sorusunun
 * cevabı "henüz dosyası yok"tur ve boş bir listeden okunmaz.
 *
 * ⚠️ DÜĞME FİLTRE DÜĞMESİNİN İKİZİ: aynı ölçü, aynı yüzey (`--card`), aynı
 * marka mürekkebi, aynı katmanlı gölge. Yan yana iki farklı hap iki ayrı
 * araç çubuğu gibi okunurdu. Telefonda yalnız ikon (36 px), adı `aria-label`.
 *
 * ⚠️ AĞIR PARÇA TEMBEL: rapor üreticisi yalnız "İndir"e basılınca iner. Ayların
 * tabloları sayfanın zaten okuduğu K&Z verisinde, ek istek yok.
 */

type Entry = { fy: string; monthKey: string };
const NO_INDEX: Entry[] = [];

/** "26-27" → ["2026-07", …, "2027-06"] — mali yılın on iki ayı, sırasıyla. */
function fyMonths(fy: string): string[] {
  const start = 2000 + Number(fy.slice(0, 2));
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(start, 6 + i, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  });
}

const keyDate = (monthKey: string) => {
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(y, m - 1, 1);
};

function PnlPresentationButtonInner({ pageFy, labeled }: { pageFy: string; labeled?: boolean }) {
  const { t, locale } = useLocale();
  const access = useAccess();
  const accent = useResolvedBrandAccent();
  const [open, setOpen] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const pnl = usePnlData();
  const index = pnl.data?.index ?? NO_INDEX;
  /** Mali yıllar, en yeni önce. */
  const fys = React.useMemo(() => [...new Set(index.map((e: Entry) => e.fy))].sort().reverse(), [index]);
  const available = React.useMemo(() => new Set(index.map((e: Entry) => e.monthKey)), [index]);
  const latestOf = React.useCallback(
    (fy: string) =>
      index.filter((e: Entry) => e.fy === fy)
        .map((e: Entry) => e.monthKey)
        .sort()
        .at(-1) ?? "",
    [index],
  );

  const [fy, setFy] = React.useState(() => (fys.includes(pageFy) ? pageFy : (fys[0] ?? "")));
  const [month, setMonth] = React.useState(() => latestOf(fy));

  /* Panel her AÇILIŞTA sayfanın dönemiyle başlar: kullanıcı üst barda 25-26
     seçtiyse sunumu da o yıl için istemesi olası. Açıkken elle yapılan seçim
     korunur. Karar olayda verilir, efektte değil (bu depoda
     `set-state-in-effect` bir kez deploy kapısını düşürdü). */
  const onOpenChange = (next: boolean) => {
    if (next) {
      const f = fys.includes(pageFy) ? pageFy : (fys[0] ?? "");
      setFy(f);
      setMonth(latestOf(f));
    }
    setOpen(next);
  };

  const pickFy = (f: string) => {
    setFy(f);
    setMonth(latestOf(f));
  };

  const longFmt = React.useMemo(
    () => new Intl.DateTimeFormat(getDateNameLocale(), { month: "long", year: "numeric" }),
    // Dil değişince biçimlendirici yeniden kurulmalı (CLAUDE.md: ay adı çağrı
    // anında okunur, memo dili taşımak zorunda).
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale],
  );

  const download = async () => {
    if (!month || busy) return;
    setBusy(true);
    try {
      const [exporter, shell] = await Promise.all([
        import("@/freight/lib/export/pnlPresentationExport"),
        import("@/freight/lib/export/presentationExport"),
      ]);
      const statement = pnl.data?.archive[month];
      if (!statement) throw new Error(`no statement for ${month}`);
      /* Belge TR ya da EN yazılır: freight metinleri RU/AR'de İngilizceye
         düşüyor, belgenin `lang`ı da içeriğinin dilini söylemeli. */
      const docLocale = locale === "tr" ? "tr" : "en";
      const brand = guardBrand(readLightBrand());
      const html = exporter.buildPnlPresentationHtml({
        statement,
        brand,
        locale: docLocale,
        t,
        preparedBy: access.label,
      });
      const name = exporter.pnlPresentationFileName(statement, docLocale, t);
      shell.downloadPresentation(html, name);
      showResultToast({ state: "success", title: t("pnl.pres.toast.ok"), detail: `${name}.html` });
      setOpen(false);
    } catch (err) {
      showResultToast({
        state: "error",
        title: t("pnl.pres.toast.err"),
        detail: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setBusy(false);
    }
  };

  // Rapor yoksa düğme hiç çizilmez: açılıp boş bir seçici gösteren bir
  // düğme, olmayan bir raporu vaat ederdi.
  if (fys.length === 0) return null;

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t("pnl.pres.buttonAria")}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
          className={cn(
            "group relative inline-flex items-center justify-center gap-2 shrink-0",
            "h-9 w-9 rounded-full sm:w-auto sm:px-3.5 sm:min-w-[6.875rem]",
            "text-[0.8125rem] font-semibold tracking-tight",
            "transition-[transform,box-shadow] duration-200 ease-out",
            hovered && "-translate-y-px",
            "active:translate-y-0 active:scale-[0.98]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          )}
          style={{
            // Filtre düğmesinin (`AdvancedFilter`, collapsible) birebir aynı
            // yüzeyi — bkz. oradaki gerekçe.
            background: "var(--card)",
            color: "var(--brand-ink)",
            boxShadow: hovered
              ? [
                  "0 0 0 1px color-mix(in oklab, var(--brand-via) 34%, transparent)",
                  "0 2px 4px 0 color-mix(in oklab, var(--foreground) 8%, transparent)",
                  "0 10px 24px -6px color-mix(in oklab, var(--foreground) 18%, transparent)",
                ].join(", ")
              : [
                  "0 0 0 1px color-mix(in oklab, var(--foreground) 10%, transparent)",
                  "0 1px 2px 0 color-mix(in oklab, var(--foreground) 6%, transparent)",
                  "0 6px 14px -4px color-mix(in oklab, var(--foreground) 12%, transparent)",
                ].join(", "),
          }}
        >
          <HugeiconsIcon icon={PresentationBarChart02Icon} size={16} strokeWidth={2} />
          <span className={labeled ? undefined : "hidden sm:inline"}>{t("pnl.pres.button")}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        collisionPadding={16}
        className="w-[min(21.25rem,calc(100vw-2rem))] gap-3 p-3.5"
      >
        <div>
          <p className="text-[0.8125rem] font-semibold text-foreground">{t("pnl.pres.pick.title")}</p>
          <p className="mt-0.5 text-[0.75rem] leading-snug text-muted-foreground">
            {t("pnl.pres.pick.lead")}
          </p>
        </div>

        <div>
          <p
            lang={locale}
            className="mb-1.5 text-[0.65625rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
          >
            {t("pnl.pres.pick.fy")}
          </p>
          <Segmented
            options={fys.map((f) => ({ value: f, label: t("pnl.pres.pick.fyValue", { fy: f }) }))}
            value={fy}
            onChange={pickFy}
            // Dokunma hedefi tabanı 28 px: küçük ekran kuralı kök yazıyı
            // %80'e indirdiğinde de altına düşmez (CLAUDE.md, yoğunluk).
            itemClassName="h-7 px-3 text-[0.75rem] [min-height:max(1.75rem,28px)] [@media(pointer:coarse)]:h-9"
            itemProps={(_, active) => ({ "aria-pressed": active })}
          />
        </div>

        <div>
          <p
            lang={locale}
            className="mb-1.5 text-[0.65625rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground"
          >
            {t("pnl.pres.pick.month")}
          </p>
          {/* Mali yılın on iki ayı HEP çizilir; dosyası olmayan ay kapalı.
              Sıra Temmuz → Haziran: okuyan mali yılı böyle sayıyor. */}
          <div role="group" aria-label={t("pnl.pres.pick.month")} className="grid grid-cols-4 gap-1.5">
            {fyMonths(fy).map((mk) => {
              const has = available.has(mk);
              const active = has && mk === month;
              const d = keyDate(mk);
              return (
                <button
                  key={mk}
                  type="button"
                  disabled={!has}
                  aria-pressed={active}
                  aria-label={longFmt.format(d)}
                  onClick={() => setMonth(mk)}
                  className={cn(
                    "h-8 [min-height:max(2rem,28px)] rounded-md text-[0.75rem] font-medium tabular-nums transition-colors",
                    "[@media(pointer:coarse)]:h-9",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
                    active
                      ? "bg-background font-semibold shadow-sm ring-1 ring-foreground/10"
                      : has
                        ? "bg-foreground/[0.05] text-foreground/[0.78] hover:bg-foreground/[0.08] hover:text-foreground"
                        : "cursor-not-allowed bg-foreground/[0.02] text-foreground/[0.45]",
                  )}
                  style={active ? { color: accent.solid } : undefined}
                >
                  {shortMonth(d)}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-[0.6875rem] leading-snug text-muted-foreground">
            {t("pnl.pres.pick.note")}
          </p>
        </div>

        <button
          type="button"
          onClick={download}
          disabled={!month || busy}
          aria-busy={busy}
          className={cn(
            "inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg",
            "bg-primary text-[0.8125rem] font-semibold text-primary-foreground transition-colors",
            "hover:bg-primary/85 active:scale-[0.99]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40",
            "disabled:cursor-not-allowed disabled:opacity-60",
          )}
        >
          <HugeiconsIcon icon={Download02Icon} size={15} strokeWidth={2} />
          {busy ? t("pnl.pres.pick.busy") : t("pnl.pres.pick.download")}
        </button>
      </PopoverContent>
    </Popover>
  );
}

/** Sunum raporu bütün segmentleri taşır: P&L kartı kapalı ya da segmentle sınırlı kişiye çizilmez. */
/** `labeled`: telefonda da adı yazar (yalnız ikon ne işe yaradığını söylemiyordu). */
export function PnlPresentationButton({ pageFy, labeled }: { pageFy: string; labeled?: boolean }) {
  const card = useEmCard("pnl");
  const scoped = usePnlSegmentScope();
  return card && !scoped ? <PnlPresentationButtonInner pageFy={pageFy} labeled={labeled} /> : null;
}
