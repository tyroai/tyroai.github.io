/**
 * ⚠️ **YENİ HUE YOK.** Dört kademe, uygulamada zaten bulunan iki tonu
 * kullanır: 1-2 `--warning` (dikkat), 3-4 `--pl-neg` (bu ekranlarda
 * "bütçe aşımı / zarar" demek — burada tam da o).
 *
 * ⚠️ **RENK TEK BAŞINA ANLAM TAŞIMAZ.** Kademe her satırda RAKAMLA da
 * yazılı: bütçeli satırda rozetin yüzdesi (oran kuşağı), bütçesizde
 * manşetteki tutar (tutar kuşağı). Renk körü okuyucu sıfır bit kaybeder.
 *
 * ⚠️ **`spine` LİTERAL DİZEDİR.** `bg-${x}` biçiminde kurulan bir sınıf
 * Tailwind'e GÖRÜNMEZ (kaynağı metin olarak tarıyor) — CLAUDE.md'de
 * ölçülmüş tuzak.
 */
export function severityTone(severity) {
  return severity >= 3
    ? {
        badge: "bg-pl-neg/12 text-pl-neg",
        tile: "bg-pl-neg/10 text-pl-neg ring-pl-neg/20",
        spine: "bg-pl-neg",
      }
    : {
        badge: "bg-warning/15 text-warning",
        tile: "bg-warning/12 text-warning ring-warning/20",
        spine: "bg-warning",
      }
}
