import * as React from "react";

/**
 * Masaüstü/tablet KPI ızgarası — dört kartın SÜTUN SAYISI viewport'a değil
 * KAPSAYICIYA bakar.
 *
 * Ölçüldü (tablet DİKEY): kabuk soldan 240px kenar çubuğu (`--sidebar-width`
 * 15rem) + 8px iç kenar boşluğu yiyor, yani 834px'lik bir dikey iPad'de
 * ızgaraya 586px kalıyor. `md:grid-cols-4` orada kartı (586−36)/4 ≈ 137px'e
 * indiriyordu; kartın etiket alanı 137 − 32 (`px-4`) − 36 (`pr-9`, köşedeki
 * ikon) = 69px'e düşüyor ve üç başlık birden kırpılıyordu: "AYLIK BÜ…",
 * "GERÇEKLE…", "BÜTÇE AŞ…" — alt satırlar da ("Bütçenin %58 ka…", "En çok
 * aşan: VENE…"). Hata tam da `md:`te başlıyor çünkü İKİ kırılma aynı
 * noktada: 768px'te kenar çubuğu açılıyor (`md:flex`) ve ızgara aynı anda
 * dörde çıkıyor — kart, kazandığı yerden fazlasını kaybediyor.
 *
 * Bu yüzden eşik viewport DEĞİL `@container`: ızgaranın genişliği viewport'un
 * fonksiyonu değil. Kenar çubuğu daralabiliyor (240 → 48px) ve sohbet rıhtımı
 * açılınca sayfa büsbütün kısalıyor; `md:` bunların hiçbirini göremez.
 *
 * 800px eşiği cihaz uzayındaki BOŞLUĞA oturur: en geniş dikey tablette
 * (1024px, 12.9") ızgara 776px, en dar yatay tablette (1080px) 832px. Yatay
 * duruş dörtlüyü olduğu gibi korur; kırpılan yalnızca dikey duruştu. Dörde
 * çıkıldığında kart en kötü ihtimalle 199px, etiket alanı 131px — başlıklar
 * sığar. Altında iki sütun kalır (834px dikeyde kart ~287px).
 *
 * Telefonda ızgara hiç çizilmez, yerini tek satırlık `KpiBar` alır: gösterme
 * kararı `md:` viewport eşiğinde kalmalı, çünkü `KpiBar` de `md:hidden` ile
 * onun tersini yapıyor — ikisi AYNI ölçüye bakmazsa ya iki KPI yüzeyi birden
 * çizilir ya da hiçbiri.
 */
export function KpiGrid({ children }: { children: React.ReactNode }) {
  return (
    // `shrink-0` sarmalayıcıya taşındı: esnek sütunun çocuğu artık bu.
    <div id="fc-kpi-cards" className="@container hidden shrink-0 md:block">
      <div className="grid grid-cols-2 gap-3 @[800px]:grid-cols-4">{children}</div>
    </div>
  );
}
