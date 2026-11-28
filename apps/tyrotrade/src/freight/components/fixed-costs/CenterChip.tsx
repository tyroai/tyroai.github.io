import * as React from "react";

/**
 * MALİYET MERKEZİ KİMLİK ÇİPİ — listeye rengi getiren şey.
 *
 * ─── NEDEN RENK BURADA, RAKAMDA DEĞİL ─────────────────────────────────
 *
 * Ekran yönetime sunuluyor ve "renkli olsun" isteği geldi. Rakamları
 * boyamak yanlış cevap: tablo kırmızı-yeşil bir ışık panosuna döner ve
 * hangi rengin YARGI hangisinin SÜS olduğu okunmaz olur. Referans
 * tasarımın rengi de rakamlardan değil KİMLİKTEN geliyor (her satırın
 * kendi renkli avatarı).
 *
 * Burada da öyle: renk merkezin ADINDAN deterministik olarak türüyor,
 * yani bir DEĞER taşımıyor — bir merkezi tanımaya yarıyor. Aynı merkez
 * her dönemde, her sıralamada, her iki temada aynı rengi alır.
 *
 * Açıklık ve doygunluk TOKEN'dan (`--chip-l` / `--chip-c`): koyu temada
 * ayrı bir palet yazmak yerine aynı hue daha açık basılır. Hue'yu hash
 * ürettiği için 25 merkez 25 ayrı renk alır ama hiçbiri "iyi/kötü"
 * demez — anlam yalnızca Fark, Fark % ve ölçerde.
 */
export function centerHue(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i += 1) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}

export function CenterChip({ name }: { name: string }) {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const mono =
    words.length >= 2
      ? (words[0][0] + words[1][0]).toUpperCase()
      : name.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase();
  return (
    <span
      aria-hidden
      style={
        {
          "--h": String(centerHue(name)),
          color: "oklch(var(--chip-l) var(--chip-c) var(--h))",
          background:
            "color-mix(in oklab, oklch(var(--chip-l) var(--chip-c) var(--h)) var(--chip-bg), transparent)",
        } as React.CSSProperties
      }
      className="grid size-7 shrink-0 place-items-center rounded-lg text-[0.65625rem] font-bold tracking-[0.02em]"
    >
      {mono}
    </span>
  );
}

