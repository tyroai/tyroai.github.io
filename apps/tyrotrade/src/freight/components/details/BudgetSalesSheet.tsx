import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AccentIconBadge } from "./AccentIconBadge";
import { formatCurrency, formatNumber } from "@/freight/lib/format";
import { expenseLabel } from "@/freight/lib/dataverse/expenseNames";
import { OverlayHostProvider } from "@/freight/lib/overlayHost";
import {
  askLayerGuardProps,
  DetailRowMenuHost,
  useDetailRowMenu,
} from "@/freight/components/details/DetailRowMenu";
import { useLocale } from "@/hooks/useLocale";
import type { Project } from "@/freight/lib/dataverse/entities";
import { DetailLine, ExpandableRow, PLStat, SheetSection } from "./budgetSales/SheetParts";
import { identOf, subForRealizedLine, useBudgetSales } from "./budgetSales/useBudgetSales";

/**
 * Gerçekleşen K&Z dökümü: satış · alım · gider, tahmini ve gerçekleşen yan yana, satır satır.
 * Sefer Takibi'ndeki Gerçekleşen K&Z kartı ve tyroEnergy sefer dosyası (Para sekmesi) açar.
 */
export function BudgetSalesSheet({
  project,
  open,
  onOpenChange,
}: {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { t } = useLocale();
  // Satırların sağ tık menüsü (TYRO'ya sor · kopyala · fatura görseli); menü portala çizilir.
  const rowMenu = useDetailRowMenu();
  const {
    lineCurrency,
    expenseCompany,
    tahminiSalesLines,
    tahminiPurchaseLines,
    tahminiExpenseLines,
    tahminiSatisUsd,
    tahminiAlimUsd,
    tahminiGiderUsd,
    gerceklesenSalesLines,
    gerceklesenPurchaseLines,
    gerceklesenExpenseLines,
    gerceklesenSatisUsd,
    gerceklesenAlimUsd,
    gerceklesenGiderUsd,
    isGiderNetCredit,
    tahminiKZ,
    gerceklesenKZ,
    tahminiMargin,
    gerceklesenMargin,
    invoicesFetching,
    purchasesFetching,
    expenseFetching,
    Icon,
    iconTone,
  } = useBudgetSales(project);

  // Kartın DIŞINDA durur; portal olayı kartın onClick'ine kabarmasın diye stopPropagation.
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        onClick={(e) => e.stopPropagation()}
        {...askLayerGuardProps}
        /* Kardeşinden GENİŞ (460 → 560): bu panel üç bölüm × iki taraf
           taşıyor ve satırlar "kalem adı + adet + tutar" üçlüsünü aynı
           satırda okutuyor. 460'ta ad ile tutar birbirine giriyordu. */
        className="w-full sm:w-[35rem] sm:max-w-[35rem] p-0 flex flex-col gap-0"
      >
        <OverlayHostProvider>
          <SheetHeader className="px-5 pt-5 pb-4 border-b border-border/40 text-left space-y-0">
            <div className="flex items-start gap-3">
              <AccentIconBadge size="sm" tone={iconTone}>
                <Icon className="size-4" strokeWidth={2} />
              </AccentIconBadge>
              <div className="min-w-0 flex-1">
                <SheetTitle className="text-[0.9375rem] font-semibold leading-snug tracking-tight">
                  {t("proj.budget.title")}
                </SheetTitle>
                <SheetDescription className="text-[0.71875rem] leading-snug mt-0.5">
                  {project.projectNo} · {t("proj.budget.eyebrow")}
                </SheetDescription>
              </div>
            </div>
            {/* ÖZET ŞERİT — "sonuç ne" sorusu üç bölümü okumadan cevaplansın.
                Kardeş panelin (`ExpenseComparisonSheet`) aynı deseni: renk
                kodlu sol çizgi, kaş etiket, tam rakam. */}
            <div className="grid grid-cols-3 gap-2 pt-4">
              <PLStat
                label={t("proj.budget.estimatedPL")}
                value={formatCurrency(tahminiKZ, "USD", { maximumFractionDigits: 0 })}
                sub={
                  tahminiMargin === null
                    ? undefined
                    : `${t("proj.budget.estimatedMargin")} ${formatNumber(tahminiMargin, 1)}%`
                }
                color="var(--pl-neutral)"
              />
              <PLStat
                label={t("proj.budget.realizedPL")}
                value={formatCurrency(gerceklesenKZ, "USD", { maximumFractionDigits: 0 })}
                sub={
                  gerceklesenMargin === null
                    ? undefined
                    : `${t("proj.budget.realizedMargin")} ${formatNumber(gerceklesenMargin, 1)}%`
                }
                color={gerceklesenKZ < 0 ? "var(--pl-neg)" : "var(--pl-pos)"}
              />
              <PLStat
                label={t("proj.budget.varianceLabel")}
                value={`${gerceklesenKZ - tahminiKZ >= 0 ? "+" : "−"}${formatCurrency(Math.abs(gerceklesenKZ - tahminiKZ), "USD", { maximumFractionDigits: 0 })}`}
                color={gerceklesenKZ - tahminiKZ < 0 ? "var(--pl-neg)" : "var(--pl-pos)"}
              />
            </div>
          </SheetHeader>
          <ScrollArea className="flex-1 min-h-0">
            <div className="px-5 py-4 space-y-4 pb-8">
                {/* ─── Satış ─── */}
                <SheetSection title={t("proj.budget.sectionSales")} color="var(--pl-pos)">
                <ExpandableRow
                  label={t("proj.budget.estimatedSales")}
                  count={tahminiSalesLines.length}
                  countLabel={t("proj.budget.salesItemUnit")}
                  value={`+${formatCurrency(tahminiSatisUsd, "USD")}`}
                  sign="positive"
                  disabled={tahminiSalesLines.length === 0}
                  faded={tahminiSatisUsd === 0}
                >
                  {tahminiSalesLines.map((l, i) => (
                    <DetailLine
                      key={i}
                      code={l.label}
                      sub={`${formatNumber(l.tons, 0)} t × ${formatCurrency(l.price, lineCurrency, { maximumFractionDigits: 2 })} / t`}
                      total={`+${formatCurrency(l.totalNative, lineCurrency)}`}
                      sign="positive"
                    />
                  ))}
                </ExpandableRow>
                <ExpandableRow
                  label={t("proj.budget.realizedSales")}
                  count={gerceklesenSalesLines.length}
                  countLabel={t("proj.budget.invoiceItemUnit")}
                  value={`+${formatCurrency(gerceklesenSatisUsd, "USD")}`}
                  sign="positive"
                  disabled={gerceklesenSalesLines.length === 0}
                  faded={gerceklesenSatisUsd === 0}
                  loading={invoicesFetching}
                >
                  {gerceklesenSalesLines.map((l, i) => (
                    <DetailLine
                      key={i}
                      code={l.label}
                      ident={identOf(t("proj.budget.orderNoLabel"), l.orderNo, l.invoiceNo)}
                      qty={l.tons ? `${formatNumber(l.tons, 0)} t` : undefined}
                      sub={subForRealizedLine(l)}
                      total={`+${formatCurrency(l.totalUsd, "USD")}`}
                      sign="positive"
                      onContextMenu={(e) =>
                        rowMenu.open(e, {
                          context: `${t("proj.budget.realizedSales")} — ${l.label}${l.orderNo ? ` · ${l.orderNo}` : ""}`,
                          value: formatCurrency(l.totalUsd, "USD"),
                          voucher: l.invoiceNo || l.orderNo || undefined,
                          // Numara `invoiceNo || orderNo` sırasıyla seçiliyor;
                          // tür de AYNI sıraya uymak zorunda, yoksa istem bir
                          // fatura numarasına "sipariş" derdi.
                          kind: l.invoiceNo ? "salesInvoice" : "salesOrder",
                          project: project.projectNo || undefined,
                        })
                      }
                    />
                  ))}
                </ExpandableRow>

                {/* ─── Alım ─── */}
                </SheetSection>

                <SheetSection title={t("proj.budget.sectionPurchase")} color="var(--pl-neutral)">
                <ExpandableRow
                  label={t("proj.budget.estimatedPurchase")}
                  count={tahminiPurchaseLines.length}
                  countLabel={t("proj.budget.purchaseItemUnit")}
                  value={`-${formatCurrency(tahminiAlimUsd, "USD")}`}
                  sign="negative"
                  disabled={tahminiPurchaseLines.length === 0}
                  faded={tahminiAlimUsd === 0}
                >
                  {tahminiPurchaseLines.map((l, i) => (
                    <DetailLine
                      key={i}
                      code={l.label}
                      sub={`${formatNumber(l.tons, 0)} t × ${formatCurrency(l.price, lineCurrency, { maximumFractionDigits: 2 })} / t`}
                      total={`-${formatCurrency(l.totalNative, lineCurrency)}`}
                      sign="negative"
                    />
                  ))}
                </ExpandableRow>
                <ExpandableRow
                  label={t("proj.budget.realizedPurchase")}
                  count={gerceklesenPurchaseLines.length}
                  countLabel={t("proj.budget.supplierInvoiceUnit")}
                  value={`-${formatCurrency(gerceklesenAlimUsd, "USD")}`}
                  sign="negative"
                  disabled={gerceklesenPurchaseLines.length === 0}
                  faded={gerceklesenAlimUsd === 0}
                  loading={purchasesFetching}
                >
                  {gerceklesenPurchaseLines.map((l, i) => (
                    <DetailLine
                      key={i}
                      code={l.label}
                      ident={identOf(t("proj.budget.orderNoLabel"), l.orderNo, l.invoiceNo)}
                      qty={l.tons ? `${formatNumber(l.tons, 0)} t` : undefined}
                      sub={subForRealizedLine(l)}
                      total={`-${formatCurrency(l.totalUsd, "USD")}`}
                      sign="negative"
                      onContextMenu={(e) =>
                        rowMenu.open(e, {
                          context: `${t("proj.budget.realizedPurchase")} — ${l.label}${l.orderNo ? ` · ${l.orderNo}` : ""}`,
                          value: formatCurrency(l.totalUsd, "USD"),
                          voucher: l.invoiceNo || l.orderNo || undefined,
                          kind: l.invoiceNo ? "purchaseInvoice" : "purchaseOrder",
                          project: project.projectNo || undefined,
                        })
                      }
                    />
                  ))}
                </ExpandableRow>

                {/* ─── Gider ─── */}
                </SheetSection>

                <SheetSection title={t("proj.budget.sectionExpense")} color="var(--pl-neg)">
                <ExpandableRow
                  label={t("proj.budget.estimatedExpense")}
                  count={tahminiExpenseLines.length}
                  countLabel={t("proj.budget.expenseItemUnit")}
                  value={`-${formatCurrency(tahminiGiderUsd, "USD")}`}
                  sign="negative"
                  disabled={tahminiExpenseLines.length === 0}
                  faded={tahminiGiderUsd === 0}
                >
                  {tahminiExpenseLines.map((l, i) => {
                    // Üstte AD, altta kod — gerçekleşen gider satırlarındaki
                    // düzenin aynısı. Ad bulunamazsa üstte kod kalır ve alt
                    // satırda tekrarlanmaz.
                    const rawCode = (l.code ?? "").trim();
                    const own = (l.name ?? "").trim();
                    const looked = expenseLabel(expenseCompany, rawCode);
                    const label =
                      own && own !== rawCode && own !== "Diğer"
                        ? own
                        : looked !== rawCode
                          ? looked
                          : own || rawCode;
                    const unit = `${formatNumber(l.tons, 0)} t × ${formatCurrency(l.unitPriceUsd, "USD", { maximumFractionDigits: 2 })} / t`;
                    return (
                      <DetailLine
                        key={i}
                        code={label}
                        sub={rawCode && rawCode !== label ? `${rawCode} · ${unit}` : unit}
                        total={`-${formatCurrency(l.totalUsd, "USD")}`}
                        sign="negative"
                      />
                    );
                  })}
                </ExpandableRow>
                <ExpandableRow
                  label={t("proj.budget.realizedExpense")}
                  count={gerceklesenExpenseLines.length}
                  countLabel={t("proj.budget.expenseRecordUnit")}
                  // Net-credit (reflections > costs) flips the sign
                  // colour so the header reads "+$X" green instead
                  // of "−$-X" garbled.
                  value={`${isGiderNetCredit ? "+" : "−"}${formatCurrency(Math.abs(gerceklesenGiderUsd), "USD")}`}
                  sign={isGiderNetCredit ? "positive" : "negative"}
                  disabled={gerceklesenExpenseLines.length === 0}
                  faded={gerceklesenGiderUsd === 0}
                  loading={expenseFetching}
                >
                  {gerceklesenExpenseLines.map((l, i) => (
                    <DetailLine
                      key={i}
                      code={l.label}
                      /* KİMLİK: masraf fişi numarası. Masraf KODU alt satırda
                         kalıyor — ikisi farklı şeyler ve fiş numarası fatura
                         görselini isteyen taraf. */
                      ident={l.expensenum ? `${t("proj.budget.expenseNoLabel")}: ${l.expensenum}` : undefined}
                      sub={
                        [
                          l.expenseId ? `${t("proj.budget.expenseItemLabel")}: ${l.expenseId}` : "",
                          l.isReflection ? t("proj.budget.reflection") : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")
                      }
                      onContextMenu={(e) =>
                        rowMenu.open(e, {
                          context: `${t("proj.budget.realizedExpense")} — ${l.label}${l.expensenum ? ` · ${l.expensenum}` : ""}`,
                          value: formatCurrency(Math.abs(l.totalUsd), "USD"),
                          voucher: l.expensenum || undefined,
                          kind: "expense",
                          project: project.projectNo || undefined,
                        })
                      }
                      // Reflection rows (Customer-side, negative
                      // totalUsd) display as "+$X" green to telegraph
                      // that they REDUCE the expense burden. Real
                      // costs (Vendor-side, positive) stay "−$X" red.
                      total={`${l.isReflection ? "+" : "−"}${formatCurrency(Math.abs(l.totalUsd), "USD")}`}
                      sign={l.isReflection ? "positive" : "negative"}
                    />
                  ))}
                </ExpandableRow>
                </SheetSection>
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
