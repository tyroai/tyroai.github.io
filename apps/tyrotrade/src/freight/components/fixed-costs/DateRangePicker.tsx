import * as React from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import ArrowDown01Icon from "@hugeicons/core-free-icons/ArrowDown01Icon";
import Calendar03Icon from "@hugeicons/core-free-icons/Calendar03Icon";
import Tick02Icon from "@hugeicons/core-free-icons/Tick02Icon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useBrandAccent } from "@/freight/hooks/useBrandAccent";
import {
  clampRange,
  toIsoDate,
  DATA_START,
  futureMaxIso,
  nextMonthRange,
  type DateBasis,
} from "@/freight/lib/dataverse/fixedCosts";
import { getNumberLocale } from "@/lib/numberLocale";
import { useLocale } from "@/hooks/useLocale";
import { cn } from "@/lib/utils";
import { getFinancialYear, makeFY } from "@/freight/lib/dashboard/financialPeriod";

/**
 * Dönem seçici.
 *
 * Yerini aldığı iki `<input type="date">` işi görüyordu ama işletim
 * sisteminin kutusuydu: her platformda başka türlü, tema tanımıyor, ve bir
 * ARALIK seçmek için iki ayrı takvimle uğraştırıyordu. Burada tek bir
 * yüzey var — solda hazır dönemler, sağda aralığı iki tıkla kuran ızgara.
 *
 * Hazır dönemler ÖNCE gelir çünkü bu ekranın normal kullanımı "bu ay" ve
 * "geçen ay"; takvimle uğraşmak istisnadır. Seçili olan kalın onay
 * işaretiyle söylenir, hover ise hayalet bir yıkama — biri diğeriyle
 * yarışmaz.
 *
 * Sınırlar takvimin kendisinde uygulanır: defterdeki ilk fişten öncesi ve
 * bugünden sonrası tıklanamaz. Aralık dışı bir gün "kapalı" görünür, çünkü
 * seçilebilir gösterip sonra kırpmak kullanıcıya yalan söylemektir.
 */

const OPTS_MONTH_YEAR = { month: "long", year: "numeric" } as const;
const OPTS_NARROW = { weekday: "narrow" } as const;
const OPTS_PILL = { day: "2-digit", month: "2-digit", year: "numeric" } as const;

/** Haftanın ilk günü. `Intl.Locale#getWeekInfo` bunu doğru cevaplardı ama
 *  tarayıcı desteği evrensel değil — CalendarMonthGrid ile aynı gerekçe. */
const FIRST_DAY: Record<string, number> = { en: 0, tr: 1, ru: 1, ar: 6 };

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function fromIso(iso: string): Date {
  // `new Date("2026-08-01")` UTC gece yarısıdır ve negatif offset'li bir
  // saat diliminde bir gün geriye düşer; parçalayarak kurmak yerel kalır.
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function dayKey(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export interface DateRange {
  from: string;
  to: string;
}

/** Hazır dönemler — hepsi `clampRange` ile sınırlara oturtulur. */
export function presetRanges(
  now: Date = new Date(),
  /** İleri tarihe izin veren sekmede "Gelecek ay" kısayolu da listelenir. */
  allowFuture = false,
): Array<{ key: string; labelKey: string; range: DateRange }> {
  const y = now.getFullYear();
  const m = now.getMonth();
  const fy = getFinancialYear(now);
  const prevFy = makeFY(fy.startYear - 1);
  const max = allowFuture ? futureMaxIso(now) : undefined;
  const mk = (a: Date, b: Date) => clampRange(toIsoDate(a), toIsoDate(b), max);
  return [
    ...(allowFuture
      ? [
          {
            key: "nextMonth",
            labelKey: "fc.date.nextMonth",
            range: nextMonthRange(now),
          },
        ]
      : []),
    { key: "thisMonth", labelKey: "fc.date.thisMonth", range: mk(new Date(y, m, 1), now) },
    { key: "lastMonth", labelKey: "fc.date.lastMonth", range: mk(new Date(y, m - 1, 1), new Date(y, m, 0)) },
    { key: "last3", labelKey: "fc.date.last3Months", range: mk(new Date(y, m - 2, 1), now) },
    /* ⚠️ DÖNEM = MALİ YIL, takvim yılı DEĞİL (istek üzerine, 2026-08-31).
       TYRO'nun mali yılı 1 Temmuz → 30 Haziran ve E.M Bakış'ın dönem
       filtresi de bunu kullanıyor (`getFinancialYear`). "Bu yıl" 1 Ocak'tan
       başlayan bir aralık veriyordu: aynı ekranda "dönem" diyen bütçe
       karşılaştırmasıyla çakışan, iki farklı yıl tanımı. Artık tek tanım
       var ve hesabı da o modül yapıyor — burada ikinci bir kopya yok. */
    {
      key: "thisFy",
      labelKey: "fc.date.thisPeriod",
      range: mk(fy.start, now),
    },
    {
      key: "lastFy",
      labelKey: "fc.date.lastPeriod",
      range: mk(prevFy.start, prevFy.end),
    },
  ];
}

export function DateRangePicker({
  range,
  onChange,
  basis,
  onBasisChange,
  allowFuture = false,
}: {
  range: DateRange;
  onChange: (next: DateRange) => void;
  /**
   * Tarih süzgecinin neye baktığı. YALNIZCA Gerçekleşen sekmesi geçer:
   * Bütçe ve karşılaştırma ayları fatura tarihine göre eşleşiyor, orada
   * temeli değiştirmek bütçeyle gerçekleşeni farklı aylardan kıyaslardı.
   * Verilmezse ikinci segment hiç çizilmez.
   */
  basis?: DateBasis;
  onBasisChange?: (next: DateBasis) => void;
  /**
   * Takvimin üst sınırını gelecek ayın sonuna taşır ve "Gelecek ay"
   * kısayolunu açar. Yalnız BÜTÇE sekmesi geçer: plan gelecek ayları
   * taşıyor. Gerçekleşen tarafta gelecek ay fiş üretmez — sınırı orada
   * açmak ay ay boş tarama demek olurdu.
   */
  allowFuture?: boolean;
}) {
  const { t, locale } = useLocale();
  const accent = useBrandAccent();
  const [open, setOpen] = React.useState(false);
  // Yarım seçim: ilk tıklanan gün. null iken bir sonraki tıklama aralığı
  // BAŞLATIR, doluyken TAMAMLAR — takvimin iki-tık sözleşmesi.
  const [anchor, setAnchor] = React.useState<Date | null>(null);
  const [hovered, setHovered] = React.useState<Date | null>(null);
  const [month, setMonth] = React.useState(() => fromIso(range.to));

  // Panel her açılışta seçili dönemin ayına döner — bir önceki gezinme
  // yarıda kalmışsa kullanıcı onu değil, kendi dönemini görmeli.
  React.useEffect(() => {
    if (open) {
      setMonth(fromIso(range.to));
      setAnchor(null);
      setHovered(null);
    }
  }, [open, range.to]);

  // `open` is the dependency on purpose: computed once at mount, the presets
  // would go stale across midnight (or a tab left open overnight).
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const presets = React.useMemo(() => presetRanges(new Date(), allowFuture), [open, allowFuture]);
  const activePreset = presets.find((p) => p.range.from === range.from && p.range.to === range.to);

  const minDay = React.useMemo(() => fromIso(DATA_START), []);
  const maxDay = React.useMemo(
    () => (allowFuture ? fromIso(futureMaxIso()) : startOfDay(new Date())),
    [allowFuture],
  );

  const numLocale = getNumberLocale();
  const pillFmt = React.useMemo(
    () => new Intl.DateTimeFormat(numLocale, OPTS_PILL),
    // getNumberLocale modül kaydından okunur; dil değişiminde tazelensin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale],
  );

  const selFrom = fromIso(range.from);
  const selTo = fromIso(range.to);

  function commit(a: Date, b: Date) {
    const lo = a <= b ? a : b;
    const hi = a <= b ? b : a;
    onChange(clampRange(toIsoDate(lo), toIsoDate(hi), allowFuture ? futureMaxIso() : undefined));
  }

  function pickDay(d: Date) {
    if (!anchor) {
      setAnchor(d);
      setHovered(d);
      return;
    }
    commit(anchor, d);
    setAnchor(null);
    setHovered(null);
    setOpen(false);
  }

  // Sürerken gösterilen aralık: yarım seçimde imlecin bulunduğu güne kadar.
  const previewFrom = anchor ? (hovered && hovered < anchor ? hovered : anchor) : selFrom;
  const previewTo = anchor ? (hovered && hovered > anchor ? hovered : anchor) : selTo;

  return (
    // TEK HAP, İKİ DÜĞME. Temel seçici tarih düğmesinin İÇİNE konamaz —
    // iç içe geçmiş iki tıklanabilir eleman geçersiz HTML'dir ve seçiciye
    // basmak takvimi de açardı. Kenarlık ve yuvarlaklık sarmalayıcıda,
    // düğmeler onun içinde: göz tek bir kontrol görür.
    <div
      className={cn(
        "inline-flex h-9 shrink-0 items-center overflow-hidden rounded-xl border transition-colors",
        "border-foreground/[0.08] bg-background/40",
        "max-md:h-10",
      )}
    >
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          // Görsel tarihler telefonda gizli: aralık erişilebilir ADA
          // taşınır, yoksa düğme yalnızca "Dönem seç" der ve hangi dönemde
          // olduğu ekran okuyucuya hiç ulaşmaz.
          aria-label={`${t("fc.date.pick")} — ${pillFmt.format(selFrom)} – ${pillFmt.format(selTo)}`}
          className={cn(
            // Telefonda İKON-ONLY: iki tarih + ayraç ~180px yiyordu ve
            // filtre satırını üçe bölüyordu. Dönem ekrandan KAYBOLMUYOR —
            // hemen altındaki bilgi şeridi "Dönem 01.08.2026 – 31.08.2026"
            // diye yazıyor; hapın işi seçtirmek, söylemek değil.
            "inline-flex h-full shrink-0 items-center gap-2 px-3 text-[0.8125rem] transition-colors",
            "max-md:w-10 max-md:justify-center max-md:gap-0 max-md:px-0",
            "hover:bg-foreground/[0.04]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40",
            open && "bg-foreground/[0.04]",
          )}
        >
          <HugeiconsIcon
            icon={Calendar03Icon}
            size={16}
            strokeWidth={1.9}
            className="shrink-0"
            style={{ color: accent.solid }}
          />
          <span className="tabular-nums font-medium text-foreground max-md:hidden">
            {pillFmt.format(selFrom)}
          </span>
          <span className="text-muted-foreground/60 max-md:hidden">–</span>
          <span className="tabular-nums font-medium text-foreground max-md:hidden">
            {pillFmt.format(selTo)}
          </span>
          {activePreset && (
            <span
              // Dar ekranda düşer: "Bu ay" rozeti ~85px yer kaplıyor ve
              // satırı 390px'in hemen üstüne çıkarıp Excel/Yenile'yi alt
              // satıra atıyordu (ölçüldü). Tarihlerin kendisi zaten aynı
              // bilgiyi taşıyor; rozet yalnızca kısayolun adı.
              className="ml-0.5 hidden rounded-md px-1.5 py-0.5 text-[0.6875rem] font-medium md:inline"
              style={{ color: "var(--brand-ink)", background: accent.tint }}
            >
              {t(activePreset.labelKey)}
            </span>
          )}
        </button>
      </PopoverTrigger>

            {/* 377px'lik sabit içerik 390px'lik bir ekrana sığmıyordu; ev ölçüsü
          (takvim/posta/dosya panelleri) `min(23rem, 100vw − 1.5rem)`. */}
      <PopoverContent
        align="start"
        sideOffset={8}
        className="w-[min(23rem,calc(100vw-1.5rem))] overflow-hidden p-0 md:w-auto"
      >
        <div className="flex">
          {/* ── Hazır dönemler — satır listesi, ızgara değil: kimse "son 3 ay"
              için takvimle güreşmek istemez. ── */}
          <div className="flex w-[8.25rem] max-md:w-[7rem] flex-col gap-0.5 border-r border-foreground/[0.06] p-2">
            {presets.map((p) => {
              const active = activePreset?.key === p.key;
              return (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => {
                    onChange(p.range);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex h-8 items-center justify-between rounded-lg px-2.5 text-left text-[0.78125rem] transition-colors",
                    active
                      ? "font-semibold text-foreground"
                      : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground",
                  )}
                  style={active ? { background: accent.tint } : undefined}
                >
                  {t(p.labelKey)}
                  {active && (
                    <HugeiconsIcon
                      icon={Tick02Icon}
                      size={12}
                      strokeWidth={3}
                      style={{ color: accent.solid }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* ── Ay ızgarası ── */}
          <div className="p-2.5">
            <MonthHeader month={month} onStep={(delta) => setMonth(new Date(month.getFullYear(), month.getMonth() + delta, 1))} />
            <MonthGrid
              month={month}
              locale={locale}
              minDay={minDay}
              maxDay={maxDay}
              from={previewFrom}
              to={previewTo}
              accent={accent}
              onHover={setHovered}
              onPick={pickDay}
            />
            <p className="mt-2 px-1 text-[0.6875rem] leading-tight text-muted-foreground/70">
              {anchor ? t("fc.date.pickEnd") : t("fc.date.pickStart")}
            </p>
            {/* TELEFONDA temel seçici BURADA. Hapın ikinci segmenti
                masaüstünde çiziliyor (`hidden md:inline-flex`): 390px'te
                filtre satırı zaten dolu ve "Oluşturma" etiketi hapı
                aramanın üstüne itiyordu. Aynı bileşen, iki mount noktası —
                aynı anda yalnız biri var. */}
            {basis && onBasisChange && (
              <div className="mt-2 border-t border-foreground/[0.06] pt-2 md:hidden">
                <p
                  lang={locale}
                  className="px-1 pb-1 text-[0.625rem] font-bold uppercase tracking-[0.12em] text-muted-foreground"
                >
                  {t("fc.date.basis")}
                </p>
                {BASIS_OPTIONS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    onClick={() => onBasisChange(o.value)}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-[0.75rem] transition-colors",
                      basis === o.value ? "bg-foreground/[0.06] font-medium" : "hover:bg-foreground/[0.04]",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{t(o.labelKey)}</span>
                    {basis === o.value && (
                      <HugeiconsIcon icon={Tick02Icon} size={14} strokeWidth={2.2} style={{ color: accent.solid }} />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>

      {/* Masaüstünde ikinci segment: "Bu ay" rozetinin sağında, aynı hapın
          içinde. Ayraç bir DÜĞME sınırıdır, süs değil. */}
      {basis && onBasisChange && (
        <>
          <span aria-hidden className="h-5 w-px shrink-0 bg-foreground/[0.1]" />
          <BasisSelect basis={basis} onChange={onBasisChange} />
        </>
      )}
    </div>
  );
}

/** Tarih temeli seçenekleri — sıra ve varsayılan TEK kaynaktan. */
const BASIS_OPTIONS: readonly { value: DateBasis; labelKey: string; shortKey: string; hintKey: string }[] = [
  {
    value: "invoice",
    labelKey: "fc.date.basis.invoice",
    shortKey: "fc.date.basis.invoice.short",
    hintKey: "fc.date.basis.invoice.hint",
  },
  {
    value: "created",
    labelKey: "fc.date.basis.created",
    shortKey: "fc.date.basis.created.short",
    hintKey: "fc.date.basis.created.hint",
  },
];

/**
 * "Fatura tarihi mi, oluşturulma tarihi mi" seçicisi.
 *
 * ⚠️ Bu bir GÖRÜNÜM ayarı değil: süzgeç fiş başlığı sorgusunda, SUNUCUDA
 * çalışıyor — temel değişince çekilen kayıt kümesi de değişir ve sayfa
 * yeniden yükler. Seçeneklerin altındaki cümle bunu söylemek için var.
 */
function BasisSelect({
  basis,
  onChange,
}: {
  basis: DateBasis;
  onChange: (next: DateBasis) => void;
}) {
  const { t, locale } = useLocale();
  const accent = useBrandAccent();
  const [open, setOpen] = React.useState(false);
  const current = BASIS_OPTIONS.find((o) => o.value === basis) ?? BASIS_OPTIONS[0];

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`${t("fc.date.basis")}: ${t(current.labelKey)}`}
          className={cn(
            // Telefonda YOK: orada aynı seçenekler takvim panelinin
            // dibinde duruyor (bkz. yukarıdaki `md:hidden` blok).
            "hidden h-full shrink-0 items-center gap-1 px-2.5 text-[0.75rem] transition-colors md:inline-flex",
            "hover:bg-foreground/[0.04]",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/40",
            open && "bg-foreground/[0.04]",
          )}
        >
          <span lang={locale} className="font-medium" style={{ color: accent.solid }}>
            {t(current.shortKey)}
          </span>
          <HugeiconsIcon
            icon={ArrowDown01Icon}
            size={13}
            strokeWidth={2}
            className="shrink-0 text-muted-foreground"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[min(19rem,calc(100vw-1.5rem))] p-1.5">
        <p
          lang={locale}
          className="px-2 pb-1 pt-0.5 text-[0.625rem] font-bold uppercase tracking-[0.12em] text-muted-foreground"
        >
          {t("fc.date.basis")}
        </p>
        {BASIS_OPTIONS.map((o) => {
          const active = o.value === basis;
          return (
            <button
              key={o.value}
              type="button"
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
              className={cn(
                "flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left transition-colors",
                active ? "bg-foreground/[0.06]" : "hover:bg-foreground/[0.04]",
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[0.78125rem] font-medium">{t(o.labelKey)}</span>
                {/* Seçeneğin ne demek olduğu satırın kendisinde: iki tarih
                    alanının farkı ERP bilmeyen için görünmez. */}
                <span className="mt-0.5 block text-[0.6875rem] leading-snug text-muted-foreground">
                  {t(o.hintKey)}
                </span>
              </span>
              {active && (
                <HugeiconsIcon
                  icon={Tick02Icon}
                  size={14}
                  strokeWidth={2.2}
                  className="mt-0.5 shrink-0"
                  style={{ color: accent.solid }}
                />
              )}
            </button>
          );
        })}
        <p className="px-2 pb-1 pt-1.5 text-[0.6875rem] leading-snug text-muted-foreground/70">
          {t("fc.date.basis.note")}
        </p>
      </PopoverContent>
    </Popover>
  );
}

function MonthHeader({ month, onStep }: { month: Date; onStep: (delta: number) => void }) {
  const { t, locale } = useLocale();
  const fmt = React.useMemo(
    () => new Intl.DateTimeFormat(getNumberLocale(), OPTS_MONTH_YEAR),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale],
  );
  return (
    <div className="mb-1.5 flex items-center gap-0.5 px-1">
      <span className="text-[0.8125rem] font-bold tracking-tight [&::first-letter]:uppercase">
        {fmt.format(month)}
      </span>
      <button
        type="button"
        onClick={() => onStep(-1)}
        aria-label={t("calendar.prevMonth")}
        className="ml-auto grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-accent/60 hover:text-foreground"
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} size={12} strokeWidth={2.2} />
      </button>
      <button
        type="button"
        onClick={() => onStep(1)}
        aria-label={t("calendar.nextMonth")}
        className="grid size-6 place-items-center rounded-md text-muted-foreground transition hover:bg-accent/60 hover:text-foreground"
      >
        <HugeiconsIcon icon={ArrowRight01Icon} size={12} strokeWidth={2.2} />
      </button>
    </div>
  );
}

function MonthGrid({
  month,
  locale,
  minDay,
  maxDay,
  from,
  to,
  accent,
  onHover,
  onPick,
}: {
  month: Date;
  locale: string;
  minDay: Date;
  maxDay: Date;
  from: Date;
  to: Date;
  accent: { solid: string; tint: string };
  onHover: (d: Date | null) => void;
  onPick: (d: Date) => void;
}) {
  const firstDayOfWeek = FIRST_DAY[locale] ?? 1;

  const { labels, cells } = React.useMemo(() => {
    const narrow = new Intl.DateTimeFormat(getNumberLocale(), OPTS_NARROW);
    const ls: string[] = [];
    for (let i = 0; i < 7; i++) {
      // 2024-01-07 bir Pazar; +weekday her gün adına denk gelir.
      ls.push(narrow.format(new Date(2024, 0, 7 + ((firstDayOfWeek + i) % 7))));
    }
    const first = new Date(month.getFullYear(), month.getMonth(), 1);
    const lead = (first.getDay() - firstDayOfWeek + 7) % 7;
    const start = new Date(first);
    start.setDate(first.getDate() - lead);
    const out: Date[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      out.push(d);
    }
    return { labels: ls, cells: out };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, firstDayOfWeek, locale]);

  const todayKey = dayKey(startOfDay(new Date()));

  return (
    <div className="grid w-[14rem] grid-cols-7 gap-y-0.5" onMouseLeave={() => onHover(null)}>
      {labels.map((l, i) => (
        <span
          key={`h${i}`}
          className="grid h-6 place-items-center text-[0.625rem] font-semibold uppercase text-muted-foreground/60"
        >
          {l}
        </span>
      ))}
      {cells.map((d) => {
        const key = dayKey(d);
        const outOfMonth = d.getMonth() !== month.getMonth();
        const disabled = d < minDay || d > maxDay;
        const inRange = d >= from && d <= to;
        const isStart = dayKey(d) === dayKey(from);
        const isEnd = dayKey(d) === dayKey(to);
        const isEdge = isStart || isEnd;
        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onMouseEnter={() => onHover(d)}
            onClick={() => onPick(startOfDay(d))}
            className={cn(
              "relative grid h-7 place-items-center text-[0.71875rem] tabular-nums transition-colors",
              // Aralığın gövdesi kare kalır, uçlar yuvarlanır — böylece
              // seçim tek bir hap gibi okunur, 30 ayrı daire gibi değil.
              inRange && !isEdge && "rounded-none",
              isStart && "rounded-l-full",
              isEnd && "rounded-r-full",
              !inRange && "rounded-full",
              disabled && "cursor-not-allowed text-muted-foreground/25",
              !disabled && outOfMonth && !inRange && "text-muted-foreground/35",
              !disabled && !outOfMonth && !inRange && "text-foreground hover:bg-foreground/[0.06]",
              inRange && !isEdge && "text-foreground",
              isEdge && "font-semibold text-white",
              key === todayKey && !inRange && "font-semibold",
            )}
            style={
              isEdge
                ? { background: accent.solid }
                : inRange
                  ? { background: accent.tint }
                  : undefined
            }
          >
            {d.getDate()}
            {key === todayKey && !isEdge && (
              <span
                aria-hidden
                className="absolute bottom-0.5 size-1 rounded-full"
                style={{ background: accent.solid }}
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
