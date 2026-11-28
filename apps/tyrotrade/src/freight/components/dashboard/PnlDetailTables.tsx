import * as React from "react";
import { useLocale } from "@/hooks/useLocale";
import { formatNumber } from "@/freight/lib/format";
import { formatAccountingCurrencyParts } from "@/freight/lib/currencyParts";
import { ChevronDown, ChevronRight } from "@/freight/icons";
import type {
  BudgetPnlMonth,
  BudgetPnlSegment,
  PnlSegmentGroup,
  RealizedPnlMonth,
  RealizedPnlSegment,
} from "@/freight/data/pnlExports";
import { cn } from "@/lib/utils";
import { buildSegTree, sumBudgetSegs, sumRealizedSegs } from "@/freight/lib/segmentTree";

/**
 * Detay panelinin İKİ tablosu — gerçekleşen ve bütçe, AYRI bileşenler.
 *
 * ─── NEDEN İKİ BİLEŞEN, NEDEN `tab` PROP'U DEĞİL ─────────────────────────
 *
 * Önceki tek `DetailTable({tab, points})` bir düşme (fall-through) taşıyordu:
 * `tab === "realized" && p.realized ? [5 hücre] : p.budget ? [3 hücre] : []`.
 * Gerçekleşen sekmesinde bütçesi olup gerçekleşeni olmayan bir ay ÜÇ bütçe
 * rakamını BEŞ gerçekleşen kolonuna basıyor ve toplamlara ekliyordu. Bugün
 * yalnızca çağıranın ön-süzgeci yüzünden görünmüyordu; iki tabloya AYNI
 * diziyi veren yığılmış düzen o kalkanı kaldırıyor.
 *
 * Ayrık prop tipleriyle o dal YAZILAMAZ hâle geliyor — kalkan yapısal.
 *
 * ─── KOLON SIRASI POWER BI'INDIR ─────────────────────────────────────────
 *
 * Sıra değiştirilemez: raporu PBI ile yan yana koyan kişi satır satır
 * karşılaştırıyor. İki tablo bu yüzden ORTAK bir metrik ızgarasına
 * zorlanmıyor. Paylaşılan şey 116px'lik AY RAYI (iki bölümün ayları tek
 * dikey hatta) ve 1100px'lik ölçü tavanı — son kolonlar (EBITDA / bütçe net
 * P&L, ikisi de alt satır) böylece aynı sağ banda düşüyor.
 */

/* ─────────── Ortak parçalar ─────────── */

/** Ay rayı — iki tabloda da aynı genişlik, aynı sol kenar. */
const MONTH_W = 116;

/**
 * ⚠️ `table-fixed` KULLANILMAZ ve bu ölçülmüş bir karardır.
 *
 * `table-fixed` + boş `<col>`lar kalan genişliği EŞİT böler; rakamlar
 * (13 haneye kadar) paylarına düşenden geniş olduğu için `whitespace-nowrap`
 * ile hücrelerinden taşıyor ve komşu kolonun üstüne biniyordu — bildirilen
 * "kolonlar satırlar birbiri içine girmiş" hatası tam olarak buydu.
 *
 * Tarayıcının otomatik ölçüsü her kolona İÇERİĞİNİN istediği kadarını
 * verir. Ay rayı yine sabit (iki tablo tek dikey hatta) ama artık `<col>`
 * ile değil hücrenin kendi genişliğiyle.
 */

/**
 * Para hücresi — `PnlGroupTable`'ın `Money`'siyle AYNI kurallar:
 * parantez negatifliğin renk dışındaki tek işareti (söndürülmez), işaret
 * ayrı tutulur (yoksa `$-98.765` çıkıyor) ve para birimi glifi HÜCREDE
 * BASILMAZ — birim kolon başlığında bir kez yazıyor. Pozitif satırlar
 * görünmez bir "hayalet parantez" taşır ki hiza matematiksiz kalsın.
 */
function money(value: number): React.ReactNode {
  const p = formatAccountingCurrencyParts(value);
  return (
    <>
      {p.paren && "("}
      {p.sign}
      {p.body}
      {p.paren && ")"}
      {!p.paren && (
        <span aria-hidden className="invisible select-none">
          )
        </span>
      )}
    </>
  );
}

/**
 * Kolon başlığı satırı (istek üzerine, 2026-08-31).
 *
 * ZEMİN TEMA RENGİ DEĞİL, KARTIN KENDİSİ (`--plane-0`). Renk zeminden
 * MÜREKKEBE taşındı: başlıklar marka tonunda ve kalın, zemin sade. Dolgulu
 * bir başlık bandı tabloyu bir "araç çubuğu" gibi gösteriyordu; oysa bu bir
 * rapor ve en koyu şey rakamlar olmalı.
 *
 * `text-brand` = `--brand-text`, paletin METİN için ayarlanmış tonu —
 * `--brand-via` çizgi/dolgu tonudur ve beyaz üstünde bazı paletlerde
 * okunmuyor.
 *
 * AYRAÇ İKİ KATMANLI: marka tonunda ince bir çizgi (%40 karışım) başlığı
 * gövdeden ayırır, altındaki `--plane-line-soft` de onu yumuşatır — tek
 * kalın çizgi cetvel gibi duruyordu.
 */
const TH =
  "sticky top-9 z-20 bg-[var(--plane-0)] " +
  "shadow-[inset_0_-1px_0_0_color-mix(in_oklab,var(--brand-via)_40%,transparent)] " +
  "px-3.5 pt-2.5 pb-2 align-bottom whitespace-nowrap leading-[1.15] " +
  "text-[0.625rem] font-bold uppercase tracking-[0.13em] text-brand text-right";

/** Başlık hücresi. Birim BAŞLIKTA bir kez; başlıklar İKİ SATIRA sarabilir
 *  ("Gerçekleşen P&L" yoksa 148px'lik bir kolon isterdi) ve `align-bottom`
 *  bir ve iki satırlık başlıkları ortak taban çizgisinde tutar. */
function HeadCell({
  label,
  unit,
  divider,
}: {
  label: string;
  unit?: string;
  /** Sonuç kolonlarının sol kenarı: solunda girdi, sağında sonuç. */
  divider?: boolean;
}) {
  return (
    <th scope="col" className={cn(TH, divider && "border-l border-[var(--plane-line)]")}>
      {label}
      {unit && <span className="num-unit ml-1 normal-case tracking-normal">{unit}</span>}
    </th>
  );
}

const TD = "px-3.5 py-2 text-right whitespace-nowrap text-foreground/[0.78]";
const TD_MONTH =
  "w-[7.25rem] pl-4 pr-3 py-2 text-left text-[0.78125rem] font-semibold text-foreground whitespace-nowrap";
const TFOOT =
  "[&>td]:bg-[var(--plane-2)] [&>td]:shadow-[inset_0_1px_0_0_var(--plane-line-strong)] " +
  "[&>td]:px-3.5 [&>td]:py-3 [&>td]:text-[0.875rem] [&>td]:font-bold [&>td]:text-foreground [&>td]:text-right";

/**
 * Satır sınıfları. ZEBRA YOK: eski `bg-foreground/[0.02]` bir düzlem
 * adımının altında kalıyordu (okunabilirlik tabanı %2,5) ve dördüncü bir
 * ton üç düzlemli kapalı ölçeği kırardı. Yerine ÇEYREK ÇİZGİSİ: 12 aylık
 * bir aktarımda her üçüncü satırın altına bir çizgi — mali yıl Temmuz'da
 * başladığı için bunlar Eyl/Ara/Mar, yani gerçek çeyrek sonları. 12'den
 * kısa aktarımda çizilmez, yoksa olmayan bir gruplama ima ederdi.
 */
function rowClass(i: number, count: number, focused: boolean): string {
  const quarterRule = count === 12 && (i + 1) % 3 === 0 && i !== count - 1;
  return cn(
    "border-t border-[var(--plane-line-soft)] first:border-t-0 [&>td]:transition-colors [&>td]:duration-100",
    quarterRule && "[&>td]:border-b [&>td]:border-[var(--plane-line)]",
    focused ? "[&>td]:bg-[var(--plane-1)]" : "hover:[&>td]:bg-[var(--plane-1)]",
  );
}

/**
 * ⚠️ RENK YALNIZ YARGI KOLONLARINDA ve YALNIZ NEGATİFTE.
 *
 * `plUsd` · `ebitdaUsd` · `netPlUsd` negatifse `pl-neg`; pozitifse TAM
 * MÜREKKEP, yeşil DEĞİL. Bir P&L'de 12 ayın 11'i pozitif olduğu için her
 * pozitifi yeşile boyamak tabloyu CLAUDE.md'nin yasakladığı kırmızı-yeşil
 * ışık panosuna çevirirdi. İşareti muhasebe parantezi taşıyor, yani renk
 * körü bir okuyucu hiçbir şey kaybetmiyor.
 *
 * `fixCostUsd` on iki satırın hepsinde negatiftir — o bir OLGU, yargı
 * değil; boyanırsa kolonun tamamı sahte bir alarma dönüşür.
 */
function judgeInk(value: number): string {
  return value < 0 ? "text-pl-neg font-semibold" : "font-semibold text-foreground";
}

function Caption({ text }: { text: string }) {
  return <caption className="sr-only">{text}</caption>;
}

/* ─────────── Segment kırılımı ─────────── */

/**
 * AYA TIKLAYINCA SEGMENT KIRILIMI (2026-09-15, istek üzerine: *"aylara
 * tıklayınca segment detayı açılsın, aynı kolonlar ile"*).
 *
 * ⚠️ **AYNI KOLONLAR, AYNI HÜCRELER.** Segment satırı ayın satırıyla birebir
 * aynı `money()` / `judgeInk()` / `formatNumber` kurallarını kullanır. İkinci
 * bir tablo yazmak, aynı rakamı iki farklı biçimde basan iki yüzey demekti.
 *
 * ⚠️ **AKORDİYON: AYNI ANDA TEK AY AÇIK.** 12 ay × 13 segment = 156 satır;
 * çoklu açıkken bir ayın kırılımı ekranı doldurup bir sonrakini görünmez
 * yapıyordu. Sabit Giderler'in maliyet merkezi ağacında verilen kararın
 * aynısı ve aynı gerekçeyle.
 *
 * ⚠️ **CHEVRON YALNIZ KIRILIMI OLAN AYDA.** `segments === null` (Power BI
 * aktarımından gelen yıllar) demek "soramadık" demek; orada açılır bir ok
 * çizmek affordansın yalan söylemesi olurdu. Bu yüzden veri katmanı `[]`
 * değil `null` taşıyor.
 *
 * ⚠️ **SATIRDA `role="button"` YOK** — deponun yazılı kuralı: ARIA'da button
 * rolü "children presentational" taşır ve satırdaki rakamlar erişilebilirlik
 * ağacından düşerdi. Açma/kapama AY HÜCRESİNDEKİ gerçek düğmededir; satırın
 * kendisi yalnız fare kolaylığı için tıklanabilir.
 *
 * ⚠️ **SEGMENT ADI ÇEVRİLMEZ.** Kaynağın kendi yazımı ("Iraq Operations" /
 * "EM Operations"); sözlüğe kopyalamak ikinci bir doğruluk kaynağı olurdu ve
 * iki sayfa aynı segmenti farklı adlandırıyor — bu bir OLGU, gizlenmemeli.
 */

/** Girinti rayı: chevron (`size-4`) + `gap-2` = 24px, deponun ray modülü. */
const TD_SEG =
  "w-[7.25rem] pl-4 pr-3 py-1.5 text-left text-[0.75rem] text-foreground/[0.78] whitespace-nowrap";
const TD_SEG_NUM = "px-3.5 py-1.5 text-right whitespace-nowrap text-[0.75rem] text-foreground/[0.78]";
/** Çukur kutu: kırılım ayın İÇİNDEN açılıyor, yanında değil. */
const SEG_ROW =
  "[&>td]:bg-[var(--plane-0)] [&>td]:shadow-[inset_0_1px_0_0_var(--plane-line-soft)]";

function MonthCell({
  label,
  focused,
  open,
  onToggle,
  count,
}: {
  label: string;
  focused: boolean;
  open: boolean;
  /** Yoksa kırılım da yok: hücre düz metin kalır. */
  onToggle?: () => void;
  count?: number;
}) {
  const { t } = useLocale();
  return (
    <td className={cn(TD_MONTH, focused && "shadow-[inset_2px_0_0_0_var(--brand-via)]")}>
      {onToggle ? (
        <button
          type="button"
          /* ⚠️ **`stopPropagation` ŞART — ÖLÇÜLMÜŞ HATA.** Satırın kendisi de
             `onClick` taşıyor (fare kolaylığı); durdurulmazsa düğmeye basmak
             İKİ KEZ tetikliyor ve akordiyon açılıp hemen kapanıyor. Ekranda
             "tıklama hiç işlemiyor" gibi görünüyordu. */
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          aria-expanded={open}
          className="flex w-full items-center gap-2 rounded-sm text-left [min-height:max(1.5rem,28px)] outline-none focus-visible:ring-2 focus-visible:ring-brand-via/40"
          title={t("dash.pnl.segments")}
        >
          {open ? (
            <ChevronDown className="size-4 shrink-0 text-foreground/[0.55]" />
          ) : (
            <ChevronRight className="size-4 shrink-0 text-foreground/[0.55]" />
          )}
          <span className="min-w-0 truncate">{label}</span>
          {count !== undefined && (
            <span className="ml-auto shrink-0 rounded-full bg-foreground/[0.06] px-1.5 text-[0.625rem] font-semibold text-foreground/[0.55] tabular-nums">
              {count}
            </span>
          )}
        </button>
      ) : (
        label
      )}
    </td>
  );
}

/* ─────────── Ara toplam taşıyan segment (grup) ─────────── */

// Ağaç `@/freight/lib/segmentTree` → `buildSegTree`: üyelik veriden
// (`segmentGroups`), grup satırı çocuklarının toplamı. Kural ve ölçümler
// orada ve `docs/features/em-bakis-pnl.md`de.

/**
 * Grup satırının ETİKET HÜCRESİ — `MonthCell`in kardeşi, aynı 24px ray.
 *
 * Kullanıcının kararı (2026-09-21): *"Trading Co.'nun kendi oku olsun."*
 * Yani ay açılınca grup KAPALI gelir; alt segmentler ikinci bir tıkla.
 *
 * ⚠️ `stopPropagation` ŞART: satırın kendisi de `onClick` taşıyor (fare
 * kolaylığı) ve durdurulmazsa düğmeye basmak İKİ KEZ tetikler, akordiyon
 * açılıp hemen kapanır. Ay hücresinde bir kez ölçülmüş hatanın aynısı.
 *
 * ⚠️ Chevron + `gap-2` = 24px, yani grup ADI bir yaprağın adıyla AYNI
 * x'te başlıyor (`pl-6`); çocuklar bir ray daha sağda (`pl-12`).
 */
function SegGroupCell({
  label,
  open,
  count,
  onToggle,
}: {
  label: string;
  open: boolean;
  count: number;
  onToggle: () => void;
}) {
  const { t } = useLocale();
  return (
    <td className={TD_SEG}>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        aria-expanded={open}
        className="flex w-full items-center gap-2 rounded-sm text-left [min-height:max(1.5rem,28px)] outline-none focus-visible:ring-2 focus-visible:ring-brand-via/40"
        title={t("dash.pnl.segments")}
      >
        {open ? (
          <ChevronDown className="size-4 shrink-0 text-foreground/[0.55]" />
        ) : (
          <ChevronRight className="size-4 shrink-0 text-foreground/[0.55]" />
        )}
        <span className="min-w-0 truncate">{label}</span>
        <span className="ml-auto shrink-0 rounded-full bg-foreground/[0.06] px-1.5 text-[0.625rem] font-semibold text-foreground/[0.55] tabular-nums">
          {count}
        </span>
      </button>
    </td>
  );
}

/**
 * Segment satırının SAYI HÜCRELERİ — grup, yaprak ve çocuk AYNI bileşeni
 * kullanır.
 *
 * ⚠️ **ÜÇ KADEME AYNI HÜCREYİ BASAR.** Grup satırı için ikinci bir hücre
 * kümesi yazmak, aynı rakamı iki farklı biçimde (ya da yarın iki farklı
 * kuralla) basan iki yüzey demekti — ay satırıyla segment satırı arasında
 * bir kez verilmiş kararın aynısı.
 */
function RealizedSegNums({ v }: { v: RealizedPnlSegment }) {
  return (
    <>
      <td className={TD_SEG_NUM}>{formatNumber(v.qtyTons, 2)}</td>
      <td className={TD_SEG_NUM}>{money(v.revenueUsd)}</td>
      <td className={cn(TD_SEG_NUM, "border-l border-[var(--plane-line)]", v.plUsd < 0 && "text-pl-neg")}>
        {money(v.plUsd)}
      </td>
      <td className={TD_SEG_NUM}>{money(v.fixCostUsd)}</td>
      <td className={cn(TD_SEG_NUM, v.ebitdaUsd < 0 && "text-pl-neg")}>{money(v.ebitdaUsd)}</td>
      <td className={cn(TD_SEG_NUM, v.netPlUsd < 0 && "text-pl-neg")}>{money(v.netPlUsd)}</td>
    </>
  );
}

function BudgetSegNums({ v }: { v: BudgetPnlSegment }) {
  return (
    <>
      <td className={TD_SEG_NUM}>{money(v.budgetAmountUsd)}</td>
      <td className={TD_SEG_NUM}>{formatNumber(v.budgetQtyTons, 2)}</td>
      <td className={cn(TD_SEG_NUM, "border-l border-[var(--plane-line)]", v.netPlUsd < 0 && "text-pl-neg")}>
        {money(v.netPlUsd)}
      </td>
    </>
  );
}

/** Çocuk satırının etiketi — grup adından tam bir ray (24px) sağda. */
const SEG_CHILD_PAD = "block truncate pl-12";

/** Açık ayın kimliği — `null` hiçbiri. Akordiyon, tek slot. */
function useAccordion() {
  const [open, setOpen] = React.useState<string | null>(null);
  return [open, (key: string) => setOpen((cur) => (cur === key ? null : key))] as const;
}

/* ─────────── Gerçekleşen ─────────── */

export function RealizedDetailTable({
  rows,
  labels,
  focusMonthKey,
  caption,
  groups,
}: {
  rows: readonly RealizedPnlMonth[];
  labels: Map<string, string>;
  focusMonthKey?: string | null;
  caption: string;
  /** Ara toplam taşıyan segmentler — bkz. `buildSegTree`. */
  groups?: readonly PnlSegmentGroup[] | null;
}) {
  const { t, locale } = useLocale();
  const [openMonth, toggleMonth] = useAccordion();
  /* ⚠️ AY VE GRUP AYRI AKORDİYONLAR, ve grup ay kapanınca SIFIRLANMAZ:
     kapanan ayın grubu zaten çizilmiyor, yeniden açan kişi bıraktığı yerden
     devam eder. Sabit Giderler'in `openCats` kararının aynısı. */
  const [openGroup, toggleGroup] = useAccordion();
  const totals = React.useMemo(
    () =>
      rows.reduce(
        (a, r) => ({
          qtyTons: a.qtyTons + r.qtyTons,
          revenueUsd: a.revenueUsd + r.revenueUsd,
          plUsd: a.plUsd + r.plUsd,
          fixCostUsd: a.fixCostUsd + r.fixCostUsd,
          ebitdaUsd: a.ebitdaUsd + r.ebitdaUsd,
          // Net P&L yalnız 26-27 aktarımında var. Toplam, DOLU ayların
          // toplamıdır; hiç dolu ay yoksa null kalır ve hücre boş basılır —
          // 0 yazmak ölçülmüş bir sıfır gibi okunurdu.
          netPlUsd:
            r.netPlUsd === null
              ? a.netPlUsd
              : (a.netPlUsd ?? 0) + r.netPlUsd,
        }),
        {
          qtyTons: 0, revenueUsd: 0, plUsd: 0, fixCostUsd: 0, ebitdaUsd: 0,
          netPlUsd: null as number | null,
        },
      ),
    [rows],
  );

  return (
    <div className="max-w-[68.75rem] max-md:overflow-x-auto">
      <table className="w-full border-collapse text-[0.78125rem] tabular-nums max-md:min-w-[47.5rem]">
        <Caption text={caption} />
        <thead>
          <tr lang={locale}>
            <th scope="col" className={cn(TH, "w-[7.25rem] pl-4 pr-3 text-left")}>
              {t("dash.pnl.month")}
            </th>
            <HeadCell label={t("dash.pnl.totalQty")} unit="t" />
            <HeadCell label={t("dash.pnl.revenue")} unit={t("fc.unit.usd")} />
            <HeadCell label={t("dash.pnl.pl")} unit={t("fc.unit.usd")} divider />
            <HeadCell label={t("dash.pnl.fixCost")} unit={t("fc.unit.usd")} />
            <HeadCell label={t("dash.pnl.ebitda")} unit={t("fc.unit.usd")} />
            <HeadCell label={t("dash.pnl.realizedNetPl")} unit={t("fc.unit.usd")} />
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const focused = r.monthKey === focusMonthKey;
            const segs = r.segments;
            /* Ağaç AY BAŞINA kurulur: rozet sayısı (üst kademe düğümü) ve
               satırlar aynı yerden gelmek zorunda — ikisi ayrı türetilse
               "8 segment" yazan bir rozet 13 satır açardı. */
            const tree = segs ? buildSegTree(segs, groups, sumRealizedSegs) : null;
            const open = openMonth === r.monthKey;
            return (
              <React.Fragment key={r.monthKey}>
                <tr
                  data-month={r.monthKey}
                  aria-current={focused ? "location" : undefined}
                  className={cn(
                    rowClass(i, rows.length, focused),
                    segs && "cursor-pointer",
                  )}
                  onClick={segs ? () => toggleMonth(r.monthKey) : undefined}
                >
                  <MonthCell
                    label={labels.get(r.monthKey) ?? r.monthKey}
                    focused={focused}
                    open={open}
                    onToggle={segs ? () => toggleMonth(r.monthKey) : undefined}
                    count={tree?.length}
                  />
                  <td className={TD}>{formatNumber(r.qtyTons, 2)}</td>
                  <td className={TD}>{money(r.revenueUsd)}</td>
                  <td className={cn(TD, "border-l border-[var(--plane-line)]", judgeInk(r.plUsd))}>
                    {money(r.plUsd)}
                  </td>
                  <td className={TD}>{money(r.fixCostUsd)}</td>
                  <td className={cn(TD, judgeInk(r.ebitdaUsd))}>{money(r.ebitdaUsd)}</td>
                  <td className={cn(TD, r.netPlUsd !== null && judgeInk(r.netPlUsd))}>
                    {r.netPlUsd === null ? "" : money(r.netPlUsd)}
                  </td>
                </tr>
                {open &&
                  tree?.map((node) => {
                    const gk = `${r.monthKey}|${node.label}`;
                    const gOpen = openGroup === gk;
                    const isGroup = node.children.length > 0;
                    return (
                      <React.Fragment key={gk}>
                        <tr
                          className={cn(SEG_ROW, isGroup && "cursor-pointer")}
                          onClick={isGroup ? () => toggleGroup(gk) : undefined}
                        >
                          {isGroup ? (
                            <SegGroupCell
                              label={node.label}
                              open={gOpen}
                              count={node.children.length}
                              onToggle={() => toggleGroup(gk)}
                            />
                          ) : (
                            <td className={TD_SEG}>
                              {/* Girinti CHEVRON GENİŞLİĞİ kadar (16 + 8 =
                                  24px): segment adı ayın adından tam bir ray
                                  sağda başlıyor, deponun ray modülü. */}
                              <span className="block truncate pl-6">{node.label}</span>
                            </td>
                          )}
                          <RealizedSegNums v={node.value} />
                        </tr>
                        {gOpen &&
                          node.children.map((c) => (
                            <tr key={gk + "|" + c.label} className={SEG_ROW}>
                              <td className={TD_SEG}>
                                <span className={SEG_CHILD_PAD}>{c.label}</span>
                              </td>
                              <RealizedSegNums v={c.value} />
                            </tr>
                          ))}
                      </React.Fragment>
                    );
                  })}
              </React.Fragment>
            );
          })}
        </tbody>
        <tfoot>
          <tr className={TFOOT}>
            <td className="pl-4 pr-3 !text-left">{t("dash.pnl.total")}</td>
            <td>{formatNumber(totals.qtyTons, 2)}</td>
            <td>{money(totals.revenueUsd)}</td>
            <td className={cn("border-l border-[var(--plane-line)]", totals.plUsd < 0 && "!text-pl-neg")}>
              {money(totals.plUsd)}
            </td>
            <td>{money(totals.fixCostUsd)}</td>
            <td className={cn(totals.ebitdaUsd < 0 && "!text-pl-neg")}>{money(totals.ebitdaUsd)}</td>
            <td className={cn(totals.netPlUsd !== null && totals.netPlUsd < 0 && "!text-pl-neg")}>
              {totals.netPlUsd === null ? "" : money(totals.netPlUsd)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/* ─────────── Bütçe ─────────── */

export function BudgetDetailTable({
  rows,
  labels,
  focusMonthKey,
  caption,
  groups,
}: {
  rows: readonly BudgetPnlMonth[];
  labels: Map<string, string>;
  focusMonthKey?: string | null;
  caption: string;
  /** Ara toplam taşıyan segmentler — bkz. `buildSegTree`. */
  groups?: readonly PnlSegmentGroup[] | null;
}) {
  const { t, locale } = useLocale();
  const [openMonth, toggleMonth] = useAccordion();
  /* Ay ve grup AYRI akordiyonlar; grup ay kapanınca sıfırlanmaz — gerçekleşen
     tablosundaki kararın aynısı. */
  const [openGroup, toggleGroup] = useAccordion();
  const totals = React.useMemo(
    () =>
      rows.reduce(
        (a, r) => ({
          budgetAmountUsd: a.budgetAmountUsd + r.budgetAmountUsd,
          budgetQtyTons: a.budgetQtyTons + r.budgetQtyTons,
          netPlUsd: a.netPlUsd + r.netPlUsd,
        }),
        { budgetAmountUsd: 0, budgetQtyTons: 0, netPlUsd: 0 },
      ),
    [rows],
  );

  return (
    <div className="max-w-[68.75rem] max-md:overflow-x-auto">
      <table className="w-full border-collapse text-[0.78125rem] tabular-nums max-md:min-w-[35rem]">
        <Caption text={caption} />
        <thead>
          <tr lang={locale}>
            <th scope="col" className={cn(TH, "w-[7.25rem] pl-4 pr-3 text-left")}>
              {t("dash.pnl.month")}
            </th>
            <HeadCell label={t("dash.pnl.budgetAmount")} unit={t("fc.unit.usd")} />
            <HeadCell label={t("dash.pnl.budgetQty")} unit="t" />
            <HeadCell label={t("dash.pnl.netPl")} unit={t("fc.unit.usd")} divider />
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const focused = r.monthKey === focusMonthKey;
            const segs = r.segments;
            const tree = segs ? buildSegTree(segs, groups, sumBudgetSegs) : null;
            const open = openMonth === r.monthKey;
            return (
              <React.Fragment key={r.monthKey}>
                <tr
                  data-month={r.monthKey}
                  aria-current={focused ? "location" : undefined}
                  className={cn(
                    rowClass(i, rows.length, focused),
                    segs && "cursor-pointer",
                  )}
                  onClick={segs ? () => toggleMonth(r.monthKey) : undefined}
                >
                  <MonthCell
                    label={labels.get(r.monthKey) ?? r.monthKey}
                    focused={focused}
                    open={open}
                    onToggle={segs ? () => toggleMonth(r.monthKey) : undefined}
                    count={tree?.length}
                  />
                  <td className={TD}>{money(r.budgetAmountUsd)}</td>
                  <td className={TD}>{formatNumber(r.budgetQtyTons, 2)}</td>
                  <td
                    className={cn(TD, "border-l border-[var(--plane-line)]", judgeInk(r.netPlUsd))}
                  >
                    {money(r.netPlUsd)}
                  </td>
                </tr>
                {open &&
                  tree?.map((node) => {
                    const gk = `${r.monthKey}|${node.label}`;
                    const gOpen = openGroup === gk;
                    const isGroup = node.children.length > 0;
                    return (
                      <React.Fragment key={gk}>
                        <tr
                          className={cn(SEG_ROW, isGroup && "cursor-pointer")}
                          onClick={isGroup ? () => toggleGroup(gk) : undefined}
                        >
                          {isGroup ? (
                            <SegGroupCell
                              label={node.label}
                              open={gOpen}
                              count={node.children.length}
                              onToggle={() => toggleGroup(gk)}
                            />
                          ) : (
                            <td className={TD_SEG}>
                              <span className="block truncate pl-6">{node.label}</span>
                            </td>
                          )}
                          <BudgetSegNums v={node.value} />
                        </tr>
                        {gOpen &&
                          node.children.map((c) => (
                            <tr key={gk + "|" + c.label} className={SEG_ROW}>
                              <td className={TD_SEG}>
                                <span className={SEG_CHILD_PAD}>{c.label}</span>
                              </td>
                              <BudgetSegNums v={c.value} />
                            </tr>
                          ))}
                      </React.Fragment>
                    );
                  })}
              </React.Fragment>
            );
          })}
        </tbody>
        <tfoot>
          <tr className={TFOOT}>
            <td className="pl-4 pr-3 !text-left">{t("dash.pnl.total")}</td>
            <td>{money(totals.budgetAmountUsd)}</td>
            <td>{formatNumber(totals.budgetQtyTons, 2)}</td>
            <td
              className={cn(
                "border-l border-[var(--plane-line)]",
                totals.netPlUsd < 0 && "!text-pl-neg",
              )}
            >
              {money(totals.netPlUsd)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
