import * as React from "react";

/**
 * E.M Bakış'ın sağ kolonundaki sefer kartlarının açık/kapalı tercihi.
 *
 * ⚠️ **KAYIT KAPALI OLANLARIN LİSTESİ, AÇIK OLANLARIN DEĞİL.** Yani bir
 * KARA liste: yarın üçüncü bir kart eklenirse kayıtta adı geçmediği için
 * AÇIK gelir. Açıkları saklasaydık, eski bir tercihi taşıyan tarayıcıda
 * yeni kart sessizce kapalı doğardı — `visibility.js`in "sırada adı
 * geçmeyen yeni kayıt SONA eklenir" kuralıyla aynı gerekçe.
 *
 * ⚠️ Değer JSON DEĞİL, virgülle ayrılmış düz metin. `orbStyle.js`te
 * ölçülmüş tuzak (her okumada yeni nesne → sonsuz render) burada
 * yapısal olarak yok: durum bileşenin kendi `useState`inde yaşıyor ve
 * depo yalnızca ilk değeri veriyor.
 *
 * Kapsam bu tarayıcıdır — tema, palet ve dil ile aynı sınıf.
 */
const STORAGE_KEY = "tyrotrade-overview-cards-v1";

export type OverviewCardId = "demurrage" | "pending";

function readCollapsed(): Set<OverviewCardId> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    return new Set(
      raw
        .split(",")
        .map((s) => s.trim())
        .filter((s): s is OverviewCardId => s === "demurrage" || s === "pending")
    );
  } catch {
    // Gizli sekme / depolama kapalı — tercih yok sayılır, kartlar açık gelir.
    return new Set();
  }
}

export interface OverviewCardState {
  isOpen: (id: OverviewCardId) => boolean;
  toggle: (id: OverviewCardId) => void;
}

export function useOverviewCardState(): OverviewCardState {
  const [collapsed, setCollapsed] = React.useState<Set<OverviewCardId>>(
    readCollapsed
  );

  const toggle = React.useCallback((id: OverviewCardId) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        window.localStorage.setItem(STORAGE_KEY, [...next].join(","));
      } catch {
        // Yazılamadıysa tercih bu oturumda yaşar, bir sonrakinde değil —
        // sessiz kalmak doğru: kullanıcı bir kartı kapattı, ona depolama
        // hatası anlatmanın karşılığı yok.
      }
      return next;
    });
  }, []);

  const isOpen = React.useCallback(
    (id: OverviewCardId) => !collapsed.has(id),
    [collapsed]
  );

  return { isOpen, toggle };
}
