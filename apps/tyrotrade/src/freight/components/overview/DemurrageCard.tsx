import * as React from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, RefreshCw } from "@/freight/icons";
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { OverviewCardHeader } from "@/freight/components/overview/OverviewCardHeader";
import {
  OverviewScrollHint,
  OverviewScrollbar,
  useScrollHint,
} from "@/freight/components/overview/OverviewScrollHint";
import { useLocale } from "@/hooks/useLocale";
import { formatCompactCurrency, formatCurrency } from "@/freight/lib/format";
import { formatDocDate } from "@/freight/lib/paymentStatus";
import { Segmented } from "@/freight/components/common/Segmented";
import { vesselRoute } from "@/freight/routes";
import { type VesselDemurrage } from "@/freight/hooks/useVesselDemurrage";
import { type VesselDetention } from "@/freight/hooks/useVesselDetention";
import type { ComponentProps } from "react";
import { useEmCard } from "@/freight/hooks/useEmCard";
import { LockedCard } from "@/freight/components/overview/LockedCard";

type DemurrageTab = "demurrage" | "detention";
const TABS: readonly DemurrageTab[] = ["demurrage", "detention"];

/**
 * "Gemi Demurajları" — seferlerin gerçekleşen demuraj gideri, en yükseğinden
 * başlayarak. Kardeşi "Ödeme Bekleyen Gemiler" ile AYNI dar kolonda alt alta
 * durur ve onun görsel dilini BİREBİR kullanır: aynı başlık (`OverviewCardHeader`),
 * aynı manşet düzeni, aynı satır yüksekliği, aynı kaydırma ipucu. İkinci bir
 * kart dili icat etmek, yan yana duran iki kartı birbirine yabancılaştırırdı.
 *
 * Veri `useVesselDemurrage`ten gelir; hangi satırın demuraj sayıldığı ve
 * yansıtmaların neden elendiği `lib/dataverse/demurrage.ts`te ölçümleriyle
 * yazılı.
 *
 * ⚠️ **KART YALNIZCA GİDERİ KONUŞUR.** Demuraj geliri ve despatch (erken
 * tahliye alacağı) veri katmanında bilinçli olarak dışarıda; burada da
 * gösterilmez. Karşılaştırmalı bir "net demuraj" kartı istenirse o AYRI bir
 * karardır — gideri alacakla toplamak bu kartın cevabını bozardı.
 *
 * ⚠️ **KART SAYFANIN DÖNEM FİLTRESİNİ İZLER** (2026-09-16, sahada
 * bildirildi: *"tüm dönemlerin demurajı geliyor gibi"*). Satırlar
 * `useVesselDemurrage`e geçilen görünür proje kümesiyle süzülür ve dönem
 * etiketi altyazıda yazılır — kardeşi "Ödeme Bekleyen Gemiler" filtreden
 * BAĞIMSIZ, çünkü o bir açık-ödeme uyarısı, bu ise bir dönem raporu.
 *
 * ⚠️ **ÜÇ BOŞ DURUM AYRI YAZILIR** ve hiçbiri ötekinin yerine geçmez:
 * "hesaplanıyor" (ilk hesap sürüyor), "hesaplanamadı" (sorgu düştü) ve
 * "demuraj yok" (hesap tamam, sonuç boş). Birini ötekinin yerine
 * göstermek — özellikle hatayı "demuraj yok" diye çizmek — bu depoda
 * defalarca yazılmış "soramadık ≠ veri yok" kuralının ihlali olurdu.
 *
 * ⚠️ **İKİ SEKME: DEMURAJ · DETENTION** (2026-09-29, istek üzerine).
 * Detention iki kaynaktan gelir (`useVesselDetention`): FATURALANMIŞ kısım
 * gider fişlerinden, faturasız kısım gemi planının demuraj notlarından.
 * İkinci bir kart açılmadı: iki sekme AYNI satır düzenini, aynı manşeti ve
 * aynı dönemi paylaşıyor, değişen yalnız kaynak. Varsayılan DEMURAJ ve seçim
 * kalıcı değil — bir KONUMdur (Sabit Giderler'in sekme kararının aynısı).
 * Tazeleme düğmesi iki sekmede de var ve AKTİF sekmenin hesabını yeniler
 * (2026-10-21'e kadar yalnız demurajdaydı — detention o gün ağa çıktı).
 */
function DemurrageCardInner({
  demurrage,
  detention,
  scopeLabel,
  open,
  onToggle,
}: {
  demurrage: VesselDemurrage;
  detention: VesselDetention;
  /**
   * Üst filtrenin dönem etiketi ("26-27 mali yılı" / "Tüm zamanlar").
   *
   * ⚠️ **ZORUNLU DEĞİL AMA YAZILMALI.** Kart 2026-09-16'dan beri sayfanın
   * dönem filtresini izliyor; yazmazsak ekrandaki manşet rakamın hangi
   * dönemi anlattığı hiçbir yerde okunmuyor ve "tüm zamanlar" sanılıyor —
   * P&L kartında "tüm segmentler" altyazısının var olma sebebiyle aynı.
   */
  scopeLabel?: string;
  open: boolean;
  onToggle: () => void;
}) {
  const { t } = useLocale();
  const [tab, setTab] = React.useState<DemurrageTab>("demurrage");
  const tabListRef = React.useRef<HTMLDivElement>(null);
  const isDetention = tab === "detention";
  const view = isDetention ? detention : demurrage;
  const { scrollRef, moreBelow, thumb, onScroll, scrollDown } = useScrollHint(
    view.rows.length,
    open
  );

  const hasRows = view.count > 0;
  // Aktif sekmenin AĞ hesabı. Detention'da yalnız faturalı kısım ağa çıkıyor;
  // notlar aynadan geliyor ve onların tek bekleme hâli aynanın hiç inmemiş
  // olması.
  const fetching = isDetention ? detention.billedFetching : demurrage.isFetching;
  const fetchError = isDetention ? detention.billedError : demurrage.error;
  const fetchedAt = isDetention
    ? detention.billedFetchedAt
    : demurrage.fetchedAt;
  const refresh = isDetention ? detention.refresh : demurrage.refresh;
  // Hesap sürerken ELDEKİ satırlar çizilmeye devam eder — tazeleme sırasında
  // kartı boşaltmak, duran bir rakamı sebepsizce kaybettirirdi.
  // Detention'da ilk hesap henüz BAŞLAMAMIŞKEN de (zamanlayıcı bir tik
  // sonra koşuyor) "hesaplanıyor" denir — o tikte boş bir liste çizilmesin.
  const showComputing =
    (fetching && !hasRows) ||
    (isDetention &&
      (!detention.ready ||
        (fetchedAt == null && fetchError == null && !hasRows)));
  const showError = !fetching && !hasRows && fetchError != null;
  const showEmpty =
    !fetching && !hasRows && fetchError == null && fetchedAt != null;
  // ⚠️ Detention'da notlar faturalardan ÖNCE gelebilir: satırlar varken
  // faturalı kısım henüz yoksa toplam EKSİKtir ve bunu söylemek zorundayız
  // ("soramadık ≠ yok").
  const billedMissing =
    isDetention && hasRows && detention.billedFetchedAt == null;

  // Sekmeler arası ok tuşu — roving tabindex (FixedCostsTabs'ın deseni).
  const focusTab = (next: DemurrageTab) => {
    setTab(next);
    requestAnimationFrame(() => {
      tabListRef.current
        ?.querySelector<HTMLButtonElement>(`[data-dm-tab="${next}"]`)
        ?.focus();
    });
  };
  const onTabKeyDown = (e: React.KeyboardEvent) => {
    const i = TABS.indexOf(tab);
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const step = e.key === "ArrowRight" ? 1 : -1;
      focusTab(TABS[(i + step + TABS.length) % TABS.length]);
    }
  };

  return (
    <GlassPanel
      tone="default"
      className={`rounded-2xl flex flex-col overflow-hidden ${
        open ? "xl:flex-1 xl:min-h-0" : "shrink-0"
      }`}
    >
      <OverviewCardHeader
        icon={Clock01Icon}
        title={t("ov.demurrage.title")}
        subtitle={(() => {
          const base = t(
            isDetention ? "ov.detention.subtitle" : "ov.demurrage.subtitle"
          );
          return scopeLabel ? `${base} · ${scopeLabel}` : base;
        })()}
        headline={hasRows ? formatCompactCurrency(view.totalUsd, "USD") : null}
        headlineTitle={formatCurrency(view.totalUsd, "USD", {
          maximumFractionDigits: 2,
        })}
        open={open}
        onToggle={onToggle}
        action={
          /* Tazeleme — hesap pahalı (ölçüldü: ~150 sn) ve 6 saat taze
             sayılıyor, yani kullanıcının elinde bir düğme OLMAK ZORUNDA.
             AKTİF sekmenin hesabını yeniler. Hesap sürerken dönen glif,
             düğme de kilitli. Başlık düğmesinin KARDEŞİ — içine konsa iç
             içe düğme olurdu. */
          <button
            type="button"
            onClick={refresh}
            disabled={fetching}
            title={t(isDetention ? "ov.detention.refresh" : "ov.demurrage.refresh")}
            aria-label={t(
              isDetention ? "ov.detention.refresh" : "ov.demurrage.refresh"
            )}
            className="shrink-0 grid size-7 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground disabled:opacity-50 [@media(pointer:coarse)]:size-9"
          >
            <RefreshCw
              className={`size-3.5 ${fetching ? "animate-spin" : ""}`}
              strokeWidth={2.25}
            />
          </button>
        }
      />

      {open && (
        <div
          ref={tabListRef}
          role="tablist"
          aria-label={t("ov.demurrage.tab.aria")}
          onKeyDown={onTabKeyDown}
          className="px-4 pb-3"
        >
          <Segmented
            options={TABS.map((v) => ({
              value: v,
              label: t(`ov.demurrage.tab.${v}`),
            }))}
            value={tab}
            onChange={(v) => setTab(v as DemurrageTab)}
            className="grid w-full grid-cols-2"
            // ⚠️ Kaba işaretçide 36px — Segmented'in h-6'sı (24px) dokunma
            // hedefi altı; sınıf LİTERAL yazılır (CLAUDE.md).
            itemClassName="min-w-0 truncate [@media(pointer:coarse)]:min-h-9"
            itemProps={(value, active) => ({
              role: "tab",
              "aria-selected": active,
              tabIndex: active ? 0 : -1,
              "data-dm-tab": value,
            })}
          />
        </div>
      )}

      {!open ? null : showComputing || showError || showEmpty ? (
        <div className="flex-1 grid place-items-center px-4 pb-6 pt-2">
          <p className="text-[0.78125rem] text-muted-foreground text-center">
            {showComputing
              ? t(isDetention ? "ov.detention.loading" : "ov.demurrage.computing")
              : showError
                ? t(isDetention ? "ov.detention.failed" : "ov.demurrage.failed")
                : t(isDetention ? "ov.detention.empty" : "ov.demurrage.empty")}
          </p>
        </div>
      ) : (
        <>
          {/* Manşet — kardeş kartla aynı düzen: solda toplam, sağda sefer
              sayısı. Renk YOK: her satır aynı derecede "demuraj" ve
              boyamak kartı yalancı bir alarm panosuna çevirirdi.
              Sefer sütunu kartın kenarına değil, alttaki satırların
              TUTARLARININ hizasına oturur (2026-09-28, sahada): kaydırıcı
              pr-5 + satır px-2 + ok + gap = 50px. */}
          <div className="ml-4 mr-[3.125rem] flex items-end justify-between gap-3 pb-3">
            <div className="min-w-0">
              <div className="text-[0.5625rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground/70">
                {t(isDetention ? "ov.detention.total" : "ov.demurrage.total")}
              </div>
              <div
                className="mt-1 text-[1.625rem] font-bold tabular-nums leading-none text-foreground"
                title={formatCurrency(view.totalUsd, "USD", {
                  maximumFractionDigits: 2,
                })}
              >
                {formatCompactCurrency(view.totalUsd, "USD")}
              </div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-[0.9375rem] font-semibold tabular-nums leading-none text-foreground/75">
                {view.count}
              </div>
              <div className="mt-1 text-[0.625rem] leading-none text-muted-foreground">
                {t("ov.common.voyage")}
              </div>
            </div>
          </div>
          {billedMissing && (
            <p className="mx-4 -mt-1 pb-2 text-[0.65625rem] leading-snug text-muted-foreground">
              {t(
                detention.billedError != null
                  ? "ov.detention.partialFailed"
                  : "ov.detention.partialPending"
              )}
            </p>
          )}

          <div className="relative flex-1 min-h-0">
            <div
              ref={scrollRef}
              onScroll={onScroll}
              className="no-scrollbar h-full max-h-[52vh] xl:max-h-none py-1.5 pl-2 pr-5 overflow-y-auto overscroll-contain"
            >
              {view.rows.map((r) => (
                <Link
                  key={r.projectNo}
                  to={vesselRoute(r.projectNo)}
                  state={{ focusProjectNo: r.projectNo }}
                  className="group flex min-w-0 items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-foreground/[0.045]"
                  title={`${r.projectNo} ${t("ov.demurrage.openInProjects")}`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[0.78125rem] font-medium text-foreground/90">
                      {/* Gemi adı yoksa "—" (kartın girilmemiş tutar
                          çizgisinin aynısı); ekran okuyucu "Gemi adı yok"
                          duyar. Proje numarası zaten altta (kural
                          `lib/vesselLabel.ts`). */}
                      {r.label || (
                        <span className="font-normal text-muted-foreground">
                          <span aria-hidden>—</span>
                          <span className="sr-only">{t("ov.common.noVessel")}</span>
                        </span>
                      )}
                    </div>
                    <div className="truncate text-[0.65625rem] text-muted-foreground">
                      {r.projectNo}
                    </div>
                  </div>
                  <span className="shrink-0 text-right">
                    <span
                      className="block text-[0.78125rem] font-bold tabular-nums text-foreground"
                      title={formatCurrency(r.totalUsd, "USD", {
                        maximumFractionDigits: 2,
                      })}
                    >
                      {formatCompactCurrency(r.totalUsd, "USD")}
                    </span>
                    {/* En yeni demuraj hareketinin tarihi — kaç satırdan
                        toplandığı değil. Okuyanın sorusu "bu ne zaman
                        oldu"; satır sayısı bir iç ayrıntı.
                        ⚠️ DETENTION'DA TARİH YOK (2026-09-29, istek
                        üzerine): orada bir fiş tarihi yok, elde olan
                        limandaki olayın tarihi (tahliye/yükleme bitişi) ve
                        satırda "detention'ın tarihi" diye okunuyordu. O
                        tarih yalnız dönem süzgecinin temeli olarak kalır. */}
                    {!isDetention &&
                      !((r.estimatedUsd ?? 0) >= 1) &&
                      r.latestDate && (
                        <span className="mt-0.5 block text-[0.65625rem] tabular-nums leading-none text-muted-foreground">
                          {formatDocDate(r.latestDate)}
                        </span>
                      )}
                    {/* Detention'da tarihin yerinde FATURALI kısım
                        (2026-10-21): satır not + fatura toplamı ve okuyanın
                        sorusu "ne kadarı kesildi". Tamamı faturalıysa tek
                        kelime, kısmen ise faturalı tutar — kalanı nottan.
                        Demurajda da AYNISI: satırda gemi planı
                        notundan tahmini tutar varsa tarihin yerinde faturalı
                        kısım yazar; tamamı faturalıysa tarih kalır. */}
                    {(() => {
                      const billed = isDetention
                        ? "billedUsd" in r
                          ? r.billedUsd
                          : 0
                        : (r.estimatedUsd ?? 0) >= 1
                          ? r.totalUsd - (r.estimatedUsd ?? 0)
                          : 0;
                      if (!(billed >= 1)) return null;
                      return (
                        <span className="mt-0.5 block text-[0.65625rem] tabular-nums leading-none text-muted-foreground">
                          {Math.abs(billed - r.totalUsd) < 1
                            ? t("ov.detention.billedAll")
                            : t("ov.detention.billedPart", {
                                v: formatCompactCurrency(billed, "USD"),
                              })}
                        </span>
                      );
                    })()}
                  </span>
                  <ArrowUpRight
                    className="size-3 text-muted-foreground/50 transition-opacity shrink-0 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100"
                    strokeWidth={2.25}
                  />
                </Link>
              ))}
            </div>
            <OverviewScrollHint
              moreBelow={moreBelow}
              onScrollDown={scrollDown}
            />
            <OverviewScrollbar thumb={thumb} scrollRef={scrollRef} />
          </div>
        </>
      )}
    </GlassPanel>
  );
}

/** E.M Bakış kart kapısı (`tyro_emcards`): kişiye kapalıysa kartın yerine kilitli kutu. */
export function DemurrageCard(props: ComponentProps<typeof DemurrageCardInner>) {
  return useEmCard("demurrage") ? <DemurrageCardInner {...props} /> : <LockedCard titleKey="dash.locked.demurrage" />;
}
