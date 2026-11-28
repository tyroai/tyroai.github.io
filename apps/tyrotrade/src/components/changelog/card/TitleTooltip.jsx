import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

/**
 * Kart başlığının BALONU — iki kart da bunu kullanır (2026-09-11, istek
 * üzerine: *"kartta başlık uzunluğu iki satırı geçmeyecek, geçtiği ölçüde
 * ... nokta koy; üstüne gelince tooltip çıkar, tüm başlığı öyle görürüm,
 * her iki kartta da"*).
 *
 * ⚠️ **BALON HER ZAMAN ÇİZİLİR, "yalnız kırpıldıysa" DEĞİL.** Kırpılmayı
 * ölçmek `scrollHeight > clientHeight` ister; kart bir KARUSEL ve sayfa
 * değişince DOM düğümü aynı kalıyor, yalnız metin değişiyor — `ResizeObserver`
 * tetiklenmez (kutu iki satıra sabit), ölçüm için başlığa bağlı bir efekt +
 * `setState` gerekirdi ve o da `react-hooks/set-state-in-effect`e takılır.
 * Kısa başlıkta balon görüneni tekrar eder; bu, uzun başlıkta metni hiç
 * gösterememekten iyi bir takas — ve istek zaten "tüm başlığı göreyim"di.
 *
 * ⚠️ **`title` ÖZNİTELİĞİ DEĞİL.** Bu depoda defalarca ölçülen kural: `title`
 * geç açılır, biçimsizdir ve DOKUNMATİKTE HİÇ AÇILMAZ. Radix balonu klavye
 * odağında da açılır.
 *
 * ⚠️ Dokunmatikte balon yok ve bu KAYIP DEĞİL: başlığa dokunmak zaten kaydın
 * Yenilikler sayfasındaki satırına götürüyor, tam metin orada.
 */
export function TitleTooltip({ label, children }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      {/* 224px'lik bir kartın yanında 260px'lik balon: iki-üç satırda tam
          başlığı taşır, ekran dışına taşmaz (Radix zaten çeviriyor). */}
      <TooltipContent side="top" align="start" sideOffset={6} className="max-w-[16.25rem] text-pretty">
        {label}
      </TooltipContent>
    </Tooltip>
  )
}
