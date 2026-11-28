import * as React from "react";
import { motion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import type { IconSvgElement } from "@hugeicons/react";
import { GlassPanel } from "@/freight/components/glass/GlassPanel";
import { RichTooltip } from "@/freight/components/common/RichTooltip";
import type { IconBadgeTone } from "@/freight/components/details/AccentIconBadge";
import { useLocale } from "@/hooks/useLocale";

/**
 * KPI kartı. Değerler mürekkep rengindedir ve PROPORTIONAL rakamla basılır
 * (tabular-nums her rakama "0" genişliği verir, "121" display boyutunda
 * gevşek durur; kolon hizası gereken yer tablodur, burası değil). Bölgenin
 * tek vurgusu Toplam tutar'ın etiket noktasıdır — sayı boyanmaz.
 */
export function StatTile({
  label,
  index,
  icon,
  tone,
  reduceMotion,
  title,
  footer,
  hint,
  hintNote,
  meter,
  children,
}: {
  label: string;
  index: number;
  icon: IconSvgElement;
  tone: IconBadgeTone;
  reduceMotion: boolean;
  /** Tam biçimli değer — dar ekranda kırpılan sayının hover karşılığı. */
  title?: string;
  /** İkincil satır — sayının bağlamı. */
  footer?: React.ReactNode;
  /** Üstüne gelince: bu sayı TAM OLARAK neyi sayıyor. */
  hint?: string;
  /** İnce ayrıntı — kuralın istisnası, uyarı. */
  hintNote?: string;
  /**
   * Rakamın geometrik ortağı: 0–1 arası tek bir dolu çubuk.
   *
   * ⚠️ Ölçeği BİLİNMEYEN bir çubuk YALANDIR; yalnızca dürüst bir paydası
   * olan kartlara verilir. "444 bütçe satırı"nın paydası yoktur, o kart
   * çubuksuz kalır ve ızgara bozulmaz (yükseklik hücreden gelir).
   *
   * ⚠️ Dolgu NÖTR mürekkeptir, kartın `tone`u DEĞİL: `TONE_EXPENSE`
   * `var(--pl-neg)` (kırmızı) ve `TONE_CARGO` `var(--warning)` (kehribar)
   * — o renkler aynı ekranda "bütçe aşıldı" ve "uyarı" demek. Rakamın
   * hemen altına 4px'lik dolu bir kırmızı çubuk koymak, bütçenin altında
   * kalınan bir kartı aşım gibi okuturdu. Çubuk bir MİKTAR gösterir,
   * bir YARGI değil.
   */
  meter?: { fraction: number; label: string };
  children: React.ReactNode;
}) {
  const { locale } = useLocale();
  const tile = (
      <GlassPanel
        tone="subtle"
        // `h-full` + flex sütun: ızgara hücresi zaten en uzun karta göre
        // geriliyor ama panel içerik boyundaydı, yani alt satırı bir
        // kelimeyle uzayan kart ötekilerden yüksek çıkıyordu (dört kart
        // yan yana duruyor, farkı göz anında yakalıyor). Yükseklik artık
        // hücreden gelir; hizayı alttaki `mt-auto` tutar.
        // `kpi-tile` KATMANSIZ bir sınıf (src/index.css). Zorunlu:
        // `.glass` da katmansız ve Tailwind yardımcıları
        // `@layer utilities` içinde, yani `rounded-2xl` ve
        // `hover:shadow-*` .glass'ın border-radius/box-shadow
        // beyanlarını GEÇEMİYOR — kart 16px değil 10px çiziliyordu ve
        // hover halkası hiç çizilmiyordu (ölçüldü).
        className="kpi-tile group relative flex h-full flex-col overflow-hidden px-4 py-4 transition-shadow duration-200"
        style={{ "--kpi-ring": tone.ring } as React.CSSProperties}
      >
        {/* İKONUN ARKASINDAKİ IŞIMA KALDIRILDI (2026-08-31, istek üzerine).
            Dekoratifti — bir bilgi taşımıyordu ve köşede bulanık bir renk
            lekesi bırakıyordu. Kartın kimliğini ikonun kendi tonu zaten
            söylüyor; ışıma o sinyali güçlendirmiyor, üstüne bulanıklık
            koyuyordu. Hover halkası (`--kpi-ring`) yerinde. */}
        {/* Köşe işareti: ikon başlığın solunda değil kartın SAĞ ÜSTÜNDE.
            Etiket ve rakam böylece aynı hizadan başlar — göz kartı soldan
            aşağı okur, ikon kimliği kenardan sessizce söyler. Çıplak çizgi:
            ne dolgu, ne kuyu, ne çember. 24px, ikonun 24 birimlik ızgarasıyla
            birim başına tam piksel verir. */}
        <HugeiconsIcon
          icon={icon}
          size={24}
          strokeWidth={1.5}
          aria-hidden
          className="pointer-events-none absolute right-4 top-4 shrink-0"
          style={{ color: tone.solid }}
        />
        <div className="relative flex min-w-0 flex-1 flex-col">
          {/* pr-9: etiket köşedeki ikonun altına kaçmasın.
              Kaş tipografisi tablo kolon başlıklarıyla BİREBİR aynı
              formül: KPI şeridi böylece tablonun "üst satırı" gibi
              okunur, iki ayrı dil konuşmaz.
              `lang` ZORUNLU: CSS `uppercase` Türkçe'de "Maliyet Merkezi"
              → "MALIYET MERKEZI" (noktasız I) yazar. */}
          <div
            lang={locale}
            className="truncate pr-9 text-[0.625rem] font-bold uppercase tracking-[0.13em] text-foreground/[0.55]"
          >
            {label}
          </div>
          {/* Rakam satırının yüksekliği SABİT. Ölçüldü: `AnimatedNumber`
              (NumberFlow) 22px yazı boyunda 34px'lik bir kutu çiziyor, düz
              bir `<span>` ise 22px — aynı satırdaki dört karttan biri düz
              metin bastığında (ör. parantezli muhasebe biçimindeki Fark)
              rakamı ötekilerden 6px yukarıda duruyordu. Kartlar aynı boyda
              olsa bile göz o kaymayı yakalıyor. */}
          <div
            title={title}
            className="mt-1 flex h-[2.125rem] items-center text-[1.375rem] font-bold leading-none tracking-tight text-foreground"
          >
            <span className="min-w-0 truncate">{children}</span>
          </div>
          {meter && (
            <div className="mt-2.5">
              <div
                role="img"
                aria-label={meter.label}
                className="relative h-[0.25rem] w-full overflow-hidden rounded-full bg-[var(--plane-2)] ring-1 ring-[var(--plane-line-soft)]"
              >
                <span
                  aria-hidden
                  // `width` DEĞİL `transform`: width layout tetikler,
                  // scaleX yalnız compositor'da çalışır.
                  className="absolute inset-y-0 left-0 w-full origin-left rounded-full bg-[color-mix(in_oklab,var(--foreground)_45%,transparent)] transition-transform duration-500 ease-out motion-reduce:transition-none"
                  style={{ transform: `scaleX(${Math.min(1, Math.max(0, meter.fraction))})` }}
                />
              </div>
            </div>
          )}

          {footer && (
            // `mt-auto`: alt satır kartın DİBİNE yaslanır. Yoksa alt
            // satırı olmayan (ya da kısa olan) bir kartta rakam yukarıda,
            // ötekinde aşağıda duruyordu.
            <div className="mt-auto pt-2 truncate text-[0.65625rem] leading-[0.875rem] text-foreground/[0.45]">
              {footer}
            </div>
          )}
        </div>
      </GlassPanel>
  );

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04, ease: [0.22, 1, 0.36, 1] }}
      className="h-full min-w-0"
    >
      {/* Kart, ne saydığını üstüne gelince söyler. Bu sayıların hepsi
          kapsam kurallarına bağlı ("25 şirketten 10'u" gibi) ve o kural
          ekranda hiçbir yerde yazmıyordu — sormak yerine okunabilsin. */}
      {hint ? (
        <RichTooltip
          icon={icon}
          title={label}
          lead={hint}
          note={hintNote}
          side="bottom"
          align="start"
          width={300}
        >
          {tile}
        </RichTooltip>
      ) : (
        tile
      )}
    </motion.div>
  );
}

