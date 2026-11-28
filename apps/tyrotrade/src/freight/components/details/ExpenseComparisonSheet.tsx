import * as React from "react";
import { ArrowLeftRight, ChevronRight } from "@/freight/icons";
import { HugeiconsIcon } from "@hugeicons/react";
import BalanceScaleIcon from "@hugeicons/core-free-icons/BalanceScaleIcon";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AccentIconBadge, TONE_EXPENSE } from "./AccentIconBadge";
import { cn } from "@/lib/utils";
import { formatCurrency, formatDate, formatNumber } from "@/freight/lib/format";
import { OverlayHostProvider } from "@/freight/lib/overlayHost";
import {
  askLayerGuardProps,
  DetailRowMenuHost,
  useDetailRowMenu,
  type DetailRowTarget,
} from "@/freight/components/details/DetailRowMenu";
import { useLocale } from "@/hooks/useLocale";
import { useExpenseComparison, type RealizedItem, type RealizedRecord } from "@/freight/hooks/useExpenseComparison";
import type { Project } from "@/freight/lib/dataverse/entities";

/**
 * Gider Karşılaştırması detay paneli — kartın sağından kayan Sheet.
 *
 * İki bölme, her biri KENDİ renk-bantlı konteynerinde (göz başlıkları
 * tarayarak ayırabilsin): TAHMİNİ = marka bandı, GERÇEKLEŞEN = kâr (--pl-pos)
 * bandı. Satır tipografisi tamamen sans (mono YOK — kodlar yumuşak chip
 * olarak), 13px adlar + 11px alt satır, satırlar arası ince ayraç.
 *
 * İsim zenginleştirme: tahmini kalemlerin çoğunda metinsel ad yok
 * (yalnızca mserp_tryexpensetype kodu). Bu kod uzayı gerçekleşen
 * tarafın `mserp_expenseid`'siyle AYNI olduğundan, adı olmayan tahmini
 * kalem aynı koddaki gerçekleşen kalemin adını devralır. Eşleşen
 * kalemler iki yönde de ⇄ rozetiyle işaretlenir.
 */

/* Bölme kimlikleri — iki bölme birbirinden ayrılabilir kalmalı: TAHMİNİ
 * (plan) uygulamanın marka aksanını, GERÇEKLEŞEN (kapanmış para) K&Z kâr
 * jetonunu taşır. `solid` metin rengi olarak da kullanıldığı için marka
 * tarafında --brand-text seçildi (koyu temada açık tona döner). */
const EST = {
  solid: "var(--brand-text)",
  band: "color-mix(in oklab, var(--brand-via) 9%, transparent)",
  border: "color-mix(in oklab, var(--brand-via) 22%, transparent)",
};
const REAL = {
  solid: "var(--pl-pos)",
  band: "color-mix(in oklab, var(--pl-pos) 9%, transparent)",
  border: "color-mix(in oklab, var(--pl-pos) 22%, transparent)",
};

export function ExpenseComparisonSheet({
  open,
  onOpenChange,
  project,
  realizedRows,
  expectedUsd,
  realizedUsd,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project;
  /** Enriched rows from `useProjectExpenseLines` (signed `_usd` field). */
  realizedRows: Record<string, unknown>[];
  expectedUsd: number;
  realizedUsd: number;
}) {
  const { t } = useLocale();
  /* Gerçekleşen kayıt satırlarının sağ tık menüsü — TYRO'ya sor · kopyala ·
     fatura görseli. Kardeş panelle (`BudgetSalesCard`) AYNI kanca ve aynı
     üç eylem; iki panel aynı jesti konuşmak zorunda. */
  const rowMenu = useDetailRowMenu();
  const { realizedItems, estimateItems, estimateCodes, realizedCodes } = useExpenseComparison(project, realizedRows);

  const variance = realizedUsd - expectedUsd;
  const overBudget = variance > 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        // stopPropagation: emniyet kemeri — panel artık kartın dışında
        // ama herhangi bir üst tıklanabilirin handler'ına köpürmesin.
        onClick={(e) => e.stopPropagation()}
        {...askLayerGuardProps}
        className="w-full sm:w-[28.75rem] sm:max-w-[28.75rem] p-0 flex flex-col gap-0"
      >
        <OverlayHostProvider>
          <SheetHeader className="px-5 pt-5 pb-4 border-b border-border/40 text-left space-y-0">
            <div className="flex items-start gap-3">
              <AccentIconBadge size="sm" tone={TONE_EXPENSE}>
                <HugeiconsIcon
                  icon={BalanceScaleIcon}
                  size={16}
                  strokeWidth={2}
                />
              </AccentIconBadge>
              <div className="min-w-0 flex-1">
                <SheetTitle className="text-[0.9375rem] font-semibold leading-snug tracking-tight">
                  {t("proj.expenseSheet.title")}
                </SheetTitle>
                <SheetDescription className="text-[0.71875rem] leading-snug mt-0.5">
                  {project.projectNo} · {t("proj.expenseSheet.subtitle")}
                </SheetDescription>
              </div>
            </div>
            {/* Özet şerit — renk-kodlu sol çizgili istatistikler */}
            <div className="grid grid-cols-3 gap-2 pt-4">
              <SummaryStat
                label={t("proj.expenseSheet.estimated")}
                value={formatCurrency(expectedUsd, "USD", {
                  maximumFractionDigits: 0,
                })}
                color={EST.solid}
              />
              <SummaryStat
                label={t("proj.expenseSheet.realized")}
                value={formatCurrency(realizedUsd, "USD", {
                  maximumFractionDigits: 0,
                })}
                color={REAL.solid}
              />
              <SummaryStat
                label={t("proj.expenseSheet.difference")}
                value={`${variance >= 0 ? "+" : "−"}${formatCurrency(Math.abs(variance), "USD", { maximumFractionDigits: 0 })}`}
                color={overBudget ? "var(--pl-neg)" : "var(--pl-pos)"}
              />
            </div>
          </SheetHeader>

          <ScrollArea className="flex-1 min-h-0">
            <div className="px-5 py-4 space-y-4 pb-8">
              {/* ─── Tahmini kalemler ─── */}
              <Section
                tone={EST}
                title={t("proj.expenseSheet.estimatedItems")}
                count={estimateItems.length}
                countLabel={t("proj.expenseSheet.itemsSuffix")}
                totalUsd={expectedUsd}
                empty={
                  estimateItems.length === 0
                    ? t("proj.expenseSheet.noEstimate")
                    : null
                }
              >
                {estimateItems.map((item, i) => (
                  <ItemRow
                    key={`${item.code}-${i}`}
                    name={item.name}
                    code={item.code}
                    matched={realizedCodes.has(item.code)}
                    matchNote={t("proj.expenseSheet.matchedInRealized")}
                    sub={`${formatNumber(item.unitPriceUsd, 2)} $/t × ${formatNumber(item.tons, 0)} t`}
                    value={formatCurrency(item.totalUsd, "USD", {
                      maximumFractionDigits: 0,
                    })}
                  />
                ))}
              </Section>

              {/* ─── Gerçekleşen kalemler ─── */}
              <Section
                tone={REAL}
                title={t("proj.expenseSheet.realizedItems")}
                count={realizedItems.length}
                countLabel={t("proj.expenseSheet.itemsSuffix")}
                totalUsd={realizedUsd}
                empty={
                  realizedItems.length === 0
                    ? t("proj.expenseSheet.noRealized")
                    : null
                }
              >
                {realizedItems.map((item) => (
                  <RealizedItemRow
                    key={item.key}
                    item={item}
                    matched={estimateCodes.has(item.code)}
                    matchNote={t("proj.expenseSheet.matchedInEstimate")}
                    t={t}
                    /* Proje BURADA eklenir, `RecordRow`da değil: satır
                       bileşeni projeyi bilmiyor ve ona yalnız bu ön ek için
                       bir prop daha geçirmek, aynı bilgiyi iki kademede
                       taşımak olurdu. */
                    onRowMenu={(e, row) =>
                      rowMenu.open(e, { ...row, project: project.projectNo || undefined })
                    }
                  />
                ))}
              </Section>
            </div>
          </ScrollArea>
          <DetailRowMenuHost
            menu={rowMenu.menu}
            setMenu={rowMenu.setMenu}
            ask={rowMenu.ask}
            setAsk={rowMenu.setAsk}
          onSent={() => onOpenChange(false)}
          />
        </OverlayHostProvider>
      </SheetContent>
    </Sheet>
  );
}

/* ─────────── Building blocks ─────────── */

function SummaryStat({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div
      className="min-w-0 rounded-xl border-l-[0.1875rem] bg-foreground/[0.025] px-2.5 py-2.5"
      style={{ borderLeftColor: color }}
    >
      <div className="text-[0.625rem] uppercase tracking-wider text-muted-foreground truncate">
        {label}
      </div>
      {/* Kırpma YOK: burada kesilen şey bir PARA DEĞERİ ve "−$1.627.0…"
          okuyan kişi rakamı öğrenemez — bir ada göre çok daha kötü bir
          kayıp. Milyonluk fark tutarları üç hanenin sığmadığı yerde
          bir alt satıra iner; `tabular-nums` hizayı korur. */}
      {/* Ölçüldü: kutu 82px, "−$1.627.012" 13.5px'te 89px istiyordu ve
          eksi işareti tek başına ilk satırda kalıyordu. Dolgu 12→10px ve
          punto 13.5→12.5px ile yedi haneli işaretli tutar tek satıra
          sığar; sarma yine de duruyor, çünkü kırpmaktansa alt satıra
          inmek yeğdir. */}
      <div
        className="mt-1 text-[0.78125rem] font-bold leading-tight tabular-nums [overflow-wrap:anywhere]"
        style={{ color }}
        title={value}
      >
        {value}
      </div>
    </div>
  );
}

/** Renk-bantlı bölme konteyneri — başlık şeridi bölmenin kimlik rengini
 *  taşır, gövde satırları ince ayraçlarla ayrılır. */
function Section({
  tone,
  title,
  count,
  countLabel,
  totalUsd,
  empty,
  children,
}: {
  tone: { solid: string; band: string; border: string };
  title: string;
  count: number;
  /** Localized unit word shown after the count (e.g. "lines" / "kalem"). */
  countLabel: string;
  totalUsd: number;
  empty: string | null;
  children?: React.ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="rounded-xl overflow-hidden border"
      style={{ borderColor: tone.border }}
    >
      <div
        className="px-3.5 py-2.5 flex items-center gap-2"
        style={{ background: tone.band }}
      >
        <span
          aria-hidden
          className="size-2 rounded-full shrink-0"
          style={{ background: tone.solid }}
        />
        <span
          className="text-[0.75rem] font-bold tracking-tight flex-1 min-w-0 truncate"
          style={{ color: tone.solid }}
        >
          {title}
        </span>
        <span
          className="text-[0.6875rem] font-semibold tabular-nums shrink-0"
          style={{ color: tone.solid }}
        >
          {count} {countLabel} ·{" "}
          {formatCurrency(totalUsd, "USD", { maximumFractionDigits: 0 })}
        </span>
      </div>
      {empty ? (
        <p className="text-[0.75rem] text-muted-foreground italic px-3.5 py-4">
          {empty}
        </p>
      ) : (
        <div className="divide-y divide-border/40">{children}</div>
      )}
    </section>
  );
}

function ItemRow({
  name,
  code,
  matched,
  matchNote,
  sub,
  value,
  valueClassName,
}: {
  name: string;
  code: string;
  matched: boolean;
  matchNote: string;
  sub: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-foreground/[0.025]">
      <div className="min-w-0 flex-1">
        {/* Kırpma YOK. Bunlar ERP hareket açıklamaları ("İTHALAT BULK -
            YÜKLEME GÖZETİM…") ve tek satıra sığmıyor; detay panelinde
            okunacak asıl bilgi de bu. Rozet `inline-flex` olduğu için
            metnin akışına girer, satır sarınca sonuna yapışır. */}
        <div className="min-w-0">
          <span className="text-[0.8125rem] font-medium leading-snug text-foreground [overflow-wrap:anywhere]">
            {name}
          </span>
          {matched && (
            <>
              {" "}
              <MatchBadge note={matchNote} />
            </>
          )}
        </div>
        <div className="flex items-center gap-1.5 mt-1">
          <CodeChip code={code} />
          <span className="text-[0.6875rem] text-muted-foreground truncate">
            {sub}
          </span>
        </div>
      </div>
      <span
        className={cn(
          "text-[0.8125rem] font-bold tabular-nums shrink-0 text-foreground",
          valueClassName
        )}
      >
        {value}
      </span>
    </div>
  );
}

/** F&O `mserp_accounttype` → kısa etiket. Boş string bilinmeyen/null. */
function acctLabel(at: number | null, t: (key: string) => string): string {
  switch (at) {
    case 200000003:
      return t("proj.expenseSheet.acct.vendor");
    case 200000001:
      return t("proj.expenseSheet.acct.customer");
    case 200000000:
      return t("proj.expenseSheet.acct.ledger");
    case 200000002:
      return t("proj.expenseSheet.acct.bank");
    default:
      return "";
  }
}

/** Gerçekleşen kalem satırı — sol başında aç/kapa oku. Açılınca aggregate'i
 *  oluşturan satır-bazlı kayıtlar (masraf no + hesap tipi + ham tutar/kur +
 *  işaretli USD) alt blokta görünür. */
function RealizedItemRow({
  item,
  matched,
  matchNote,
  t,
  onRowMenu,
}: {
  item: RealizedItem;
  matched: boolean;
  matchNote: string;
  t: (key: string) => string;
  onRowMenu?: (e: React.MouseEvent, row: Omit<DetailRowTarget, "x" | "y">) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const negative = item.totalUsd < 0;
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={t("proj.expenseSheet.toggleRecords")}
        className={cn(
          "flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left transition-colors",
          open ? "bg-foreground/[0.02]" : "hover:bg-foreground/[0.025]"
        )}
      >
        <ChevronRight
          className={cn(
            "mt-[0.1875rem] size-3.5 shrink-0 text-muted-foreground/70 transition-transform duration-150",
            open && "rotate-90"
          )}
          strokeWidth={2.5}
          aria-hidden
        />
        <div className="min-w-0 flex-1">
          <div className="min-w-0">
            <span className="text-[0.8125rem] font-medium leading-snug text-foreground [overflow-wrap:anywhere]">
              {item.name}
            </span>
            {matched && (
              <>
                {" "}
                <MatchBadge note={matchNote} />
              </>
            )}
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <CodeChip code={item.code} />
            <span className="text-[0.6875rem] text-muted-foreground truncate">
              {item.rowCount} {t("proj.expenseSheet.recordsSuffix")}
            </span>
          </div>
        </div>
        {/* Negative = reflection: it REDUCES the cost, i.e. money back —
            so it takes --pl-pos rather than --success. */}
        <span
          className={cn(
            "text-[0.8125rem] font-bold tabular-nums shrink-0",
            negative ? "text-pl-pos" : "text-foreground"
          )}
        >
          {negative ? "−" : ""}
          {formatCurrency(Math.abs(item.totalUsd), "USD", {
            maximumFractionDigits: 0,
          })}
        </span>
      </button>
      {open && (
        <div className="bg-foreground/[0.025] border-t border-border/40">
          {/* Realized-tone tree-rail + indentation tie the records to the
              parent and align them under its expand control; recessed bg +
              smaller muted type below make the child level read as clearly
              nested. */}
          <div
            className="ml-6 mr-2 my-1 border-l-2 pl-3 divide-y divide-border/30"
            style={{
              borderLeftColor:
                "color-mix(in oklab, var(--pl-pos) 30%, transparent)",
            }}
          >
            {item.records.map((rec, i) => (
              <RecordRow
                key={`${rec.expenseNum}-${i}`}
                rec={rec}
                parentName={item.name}
                t={t}
                onRowMenu={onRowMenu}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Tek gerçekleşen kayıt — ana satırın altında, ikincil seviye olarak okunur:
 *  açıklama üstte, masraf no (kaydın kimliği) + tarih + hesap tipi + (USD
 *  değilse) ham tutar/kur altında. Tipografi küçük + soluk, değer hafif →
 *  üst kalemle karışmaz.
 *
 *  ⚠️ **AÇIKLAMA ÜST ADLA AYNI OLSA DA YAZILIR — ÖLÇÜLMÜŞ YANLIŞ OKUMA**
 *  (2026-09-16, sahada): kayıt, açıklaması grup başlığıyla birebir aynı
 *  olduğunda HİÇ metin basmıyordu. `PRJ000002695`te 198.000 USD'lik bir
 *  LOADING PORT DEMURRAGE satırı böylece adsız göründü ve "bu neyin
 *  gideri" sorusu cevapsız kaldı — kullanıcı onu demuraj saymadı, demuraj
 *  kartının rakamı yanlış sanıldı ve bir tur oraya harcandı.
 *
 *  Tekrar GÜRÜLTÜ değil, KANIT: okuyan her satırın ne olduğunu satırın
 *  kendisinden görmeli. Tekrarlayan metin bir kademe daha soluk basılır
 *  (`/55` yerine `/70`) — bilgi duruyor, vurgu farklı olana kalıyor. */
function RecordRow({
  rec,
  parentName,
  t,
  onRowMenu,
}: {
  rec: RealizedRecord;
  parentName: string;
  t: (key: string) => string;
  onRowMenu?: (e: React.MouseEvent, row: Omit<DetailRowTarget, "x" | "y">) => void;
}) {
  const negative = rec.usd < 0;
  const acct = acctLabel(rec.accountType, t);
  const nonUsd = rec.currency !== "" && rec.currency !== "USD";
  // Açıklama HER ZAMAN yazılır; üst adla aynıysa yalnız bir kademe daha
  // soluk basılır (bkz. bileşenin başındaki gerekçe).
  const desc = rec.description || "";
  const echoesParent = desc !== "" && desc === parentName;
  const meta = (
    <div className="flex items-center gap-x-1.5 gap-y-0.5 flex-wrap">
      <CodeChip code={rec.expenseNum || "—"} />
      {/* İşlem tarihi — kullanıcılar "bu masraf ne zaman gerçekleşti"yi
          soruyordu. Masraf numarasının hemen yanında, çünkü ikisi birlikte
          kaydı tanımlıyor. */}
      {rec.transDate && (
        <span className="text-[0.625rem] text-muted-foreground tabular-nums">
          {formatDate(rec.transDate)}
        </span>
      )}
      {acct && (
        <span className="text-[0.625rem] text-muted-foreground">{acct}</span>
      )}
      {nonUsd && (
        <span className="text-[0.625rem] text-muted-foreground tabular-nums">
          · {formatNumber(rec.nativeAmount, 2)} {rec.currency} ×{" "}
          {formatNumber(rec.rate, 4)}
        </span>
      )}
    </div>
  );
  return (
    <div
      onContextMenu={
        onRowMenu
          ? (e) =>
              onRowMenu(e, {
                /* Bağlam kaydın KENDİSİ: kalem adı + masraf fişi numarası.
                   Asistan neyi sorduğunu tam olarak biliyor ve fatura
                   görselini numarayla isteyebiliyor. */
                context: `${parentName}${rec.expenseNum ? ` · ${rec.expenseNum}` : ""}`,
                value: formatCurrency(Math.abs(rec.usd), "USD", { maximumFractionDigits: 0 }),
                voucher: rec.expenseNum || undefined,
                kind: "expense",
              })
          : undefined
      }
      className={cn(
        "flex items-start justify-between gap-3 py-1.5 pr-1",
        onRowMenu && "-mx-1 rounded px-1 transition-colors hover:bg-foreground/[0.03]",
      )}
    >
      <div className="min-w-0 flex-1">
        {desc ? (
          <>
            <div
              className={cn(
                "text-[0.71875rem] leading-snug [overflow-wrap:anywhere]",
                echoesParent ? "text-foreground/55" : "text-foreground/70",
              )}
            >
              {desc}
            </div>
            <div className="mt-0.5">{meta}</div>
          </>
        ) : (
          meta
        )}
      </div>
      <span
        className={cn(
          "text-[0.71875rem] font-medium tabular-nums shrink-0",
          negative ? "text-pl-pos" : "text-foreground/65"
        )}
      >
        {negative ? "−" : ""}
        {formatCurrency(Math.abs(rec.usd), "USD", { maximumFractionDigits: 0 })}
      </span>
    </div>
  );
}

/** Masraf kodu — mono yerine yumuşak sans chip (göz yormasın). */
function CodeChip({ code }: { code: string }) {
  return (
    <span className="inline-flex items-center h-[1.125rem] px-1.5 rounded-md bg-foreground/[0.05] text-[0.625rem] font-semibold tabular-nums text-foreground/65 shrink-0">
      {code}
    </span>
  );
}

/** İki yönlü eşleşme rozeti — aynı masraf kodu diğer bölmede de var. */
function MatchBadge({ note }: { note: string }) {
  return (
    <span
      title={note}
      className="shrink-0 inline-flex items-center justify-center size-4 rounded-full bg-brand-via/12 text-brand"
    >
      <ArrowLeftRight className="size-2.5" strokeWidth={2.5} />
    </span>
  );
}
