import * as React from "react";
import { Segmented } from "@/freight/components/common/Segmented";
import { useLocale } from "@/hooks/useLocale";

export type FcTab = "actual" | "budget" | "planned" | "pnl";

/**
 * SIRA bir okuma sırasıdır: önce sonuç (bütçenin neresindeyiz), sonra plan,
 * en sonda ham hareketler. Sayfayı açan çoğu kişi "aştık mı" diye bakıyor;
 * fiş fiş gezmek isteyen zaten dördüncü sekmeye gider.
 *
 * Planlanan, Bütçe ile Gerçekleşen'in ARASINDA duruyor (istek üzerine) ve
 * o yerleşim okuma sırasını da bozmuyor: bütçe bağlanan tutar, planlanan
 * onun üstüne konan öngörü, gerçekleşen ise olan biten.
 */
export const FC_TABS: readonly FcTab[] = ["pnl", "budget", "planned", "actual"];

/**
 * Sabit Giderler'in dört görünümü: Gerçekleşen · Planlanan · Bütçe · P&L.
 *
 * KONUM: filtre satırının İÇİNDE, tarih seçicisinin SOLUNDA. Kendi katında
 * dururken panelden bir satır (~40px) yiyordu ve o satırda tek başına
 * duruyordu; tarih hapıyla aynı hizada durunca hem yer kazanılır hem de
 * "hangi görünüm + hangi dönem" tek bakışta okunur. Başlık satırı telefonda
 * hiç çizilmediği için (`hidden sm:flex`) sekme oraya konamazdı.
 *
 * DURUM localStorage'a ve URL'ye YAZILMAZ: sekme bir KONUMdur, bir tercih
 * değil. `/fixed-costs` yer imi "sayfa" demektir ve öyle kalır — CLAUDE.md'
 * deki yedi-yer kuralı yalnızca ROTA içindir.
 *
 * KLAVYE: roving tabindex; ← → sekme değiştirir ve odaklar, Home/End uçlara
 * gider (emsal `components/chat/PromptStarters.jsx`).
 */
export function FixedCostsTabs({
  tab,
  onTabChange,
  panelMounted = true,
}: {
  tab: FcTab;
  onTabChange: (next: FcTab) => void;
  /**
   * Etkin sekmenin paneli şu an çizili mi. Yükleme sahnesinde panel yok;
   * o sırada `aria-controls` olmayan bir öğeyi gösterirdi (axe: critical).
   */
  panelMounted?: boolean;
}) {
  const { t } = useLocale();
  const listRef = React.useRef<HTMLDivElement>(null);

  // Görünen sıra TEK kaynaktan gelir: `FC_TABS`. Ayrı bir dizi yazılsaydı
  // ok tuşlarının sırası ile ekrandaki sıra sessizce ayrışırdı.
  const options = React.useMemo(
    () => FC_TABS.map((value) => ({ value, label: t(`fc.tab.${value}`) })),
    [t],
  );

  const focusTab = React.useCallback((next: FcTab) => {
    onTabChange(next);
    // Odak yeni sekmeye taşınır: roving tabindex'te eski düğme -1 olur ve
    // odak gövdeye düşerdi.
    requestAnimationFrame(() => {
      const el = listRef.current?.querySelector<HTMLButtonElement>(`[data-fc-tab="${next}"]`);
      el?.focus();
    });
  }, [onTabChange]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const i = FC_TABS.indexOf(tab);
    if (e.key === "ArrowRight") {
      e.preventDefault();
      focusTab(FC_TABS[(i + 1) % FC_TABS.length]);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      focusTab(FC_TABS[(i - 1 + FC_TABS.length) % FC_TABS.length]);
    } else if (e.key === "Home") {
      e.preventDefault();
      focusTab(FC_TABS[0]);
    } else if (e.key === "End") {
      e.preventDefault();
      focusTab(FC_TABS[FC_TABS.length - 1]);
    }
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={t("fc.tab.aria")}
      onKeyDown={onKeyDown}
      // ⚠️ `w-full` telefonda BURADA da olmak zorunda: `Segmented`in
      // `w-full`ü kendi KAPSAYICISININ genişliğine göre çözülüyor ve bu
      // sarmalayıcı genişliği olmayan bir `flex` kutusuydu — üç sekme
      // doğal genişliklerine (TR "Bütçe vs Gerçekleşen") açılıp satırdan
      // taşıyor, sağ kenar yarıda kesiliyordu.
      className="flex w-full shrink-0 items-center md:w-auto"
    >
      <Segmented
        options={options}
        value={tab}
        onChange={(v) => onTabChange(v as FcTab)}
        // Telefonda DÖRT sekme kendi satırının tamamını paylaşır (tarih hapı
        // alt satıra sarar); masaüstünde tarihin solunda sığar.
        // ⚠️ KOLON SAYISI SEKME SAYISIDIR. Planlanan eklendiğinde ızgara
        // `grid-cols-3` kaldı ve dördüncü sekme tek başına ikinci satıra
        // düştü — segmentin zemini iki satıra yayılıp "kaymış" görünüyordu
        // (bildirilen hata). Ölçüldü (390px, EN): 4 kolon × ~88px, en uzun
        // etiket iki satıra sarıp sığıyor; TR "Gerçekleşen" ~67px ≤ ~75px.
        className="grid w-full min-w-0 grid-cols-4 md:inline-flex md:w-auto"
        // Telefonda etiket İKİ SATIRA sarar, kırpılmaz. Ölçüldü (390px):
        // filtre satırı 366px içerik → sütun ~119px, yatay dolgu düşünce
        // ~107px yazı alanı kalıyor; TR "Bütçe vs Gerçekleşen" 11px
        // semibold ile ~121px, yani tek satıra SIĞMIYOR. Kırpmak
        // "Bütçe vs Gerçek…" yazardı; iki satırda "Bütçe vs" (48px) ve
        // "Gerçekleşen" (67px) rahat sığıyor ve etiket bozulmuyor.
        // `h-11` aynı zamanda düzgün bir dokunma hedefi.
        // ⚠️ `[@media(pointer:coarse)]:` LİTERAL yazılır (CLAUDE.md):
        // tablet masaüstü dalını görüyor (≥768) ve md:h-7 = 28px, dokunma
        // hedefi altı. Kaba işaretçide min-h-9 (36px) h-7'yi ezer;
        // telefonda h-11 zaten üstünde, kural no-op.
        itemClassName="h-11 min-w-0 px-1.5 leading-[1.15] md:h-7 md:px-2.5 md:truncate [@media(pointer:coarse)]:min-h-9"
        itemProps={(value, active) => ({
          role: "tab",
          "aria-selected": active,
          "aria-controls": active && panelMounted ? `fc-panel-${value}` : undefined,
          id: `fc-tab-${value}`,
          tabIndex: active ? 0 : -1,
          "data-fc-tab": value,
        })}
      />
    </div>
  );
}
