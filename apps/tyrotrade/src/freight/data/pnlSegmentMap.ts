/**
 * P&L rapor segmenti → ERP PROJE segmentleri (`mserp_tryprojectsegment`).
 *
 * Kişinin P&L segmentleri (`tyro_pnlsegments`) rapor sözlüğünde yazılı ("Trabzon (SBPP)",
 * "Iraq (Excl. Wheat)"…); E.M Bakış'ın canlı kartları ise projelerden ve bütçe satırlarından
 * (ERP sözlüğü) kuruluyor. Bu tablo ikisini bağlar ve canlı kartlar (Live Realized P&L ·
 * Dönem Performansı · detay panelleri) yalnız eşlenen segmentlerin projelerini toplar.
 *
 * ⚠️ YALNIZ AYNI MASANIN İKİ YAZIMI EŞLENİR, TAHMİN EDİLMEZ (MCP'nin `_PRES_SEGMENT_ALIASES`
 * kuralının aynısı). Bilinçli olarak EŞLENMEYENLER: `Venezuela` ↔ `Central America`
 * (kurumda yeniden adlandırma ipucu var, segment boyutunda kanıt yok), `International HQ` /
 * `Emerging Markets HQ` ↔ `International`, ve projesi olmayan gider/kâğıt masaları
 * (`CBOT Hedge Desk` · `EM Operations` · `Iraq Operations`). Eşlenmeyen bir P&L segmenti
 * canlı kartlarda HİÇBİR proje açmaz — eksik göstermek, başka masanın parasını göstermekten
 * iyidir. Operasyon teyit ederse buraya tek satır eklemek yeter.
 *
 * ⚠️ MCP'de aynı tablo var (`tyro-project-mcp` → `access/table_source.py`, `PNL_TO_ERP`);
 * değişirse ikisi birlikte değişir — sohbet ile ekran aynı rakamı söylemeli.
 */
export const PNL_TO_ERP_SEGMENTS: Readonly<Record<string, readonly string[]>> = {
  Djibouti: ["Djibouti"],
  Eritrea: ["Eritrea"],
  Ghana: ["Ghana"],
  Nigeria: ["Nigeria"],
  Iran: ["Iran"],
  Iraq: ["Iraq"],
  "Iraq (Excl. Wheat)": ["Iraq"],
  "Iraq Wheat": ["Iraq Wheat"],
  Papertrade: ["Paper Trade"],
  "Trabzon (SBPP)": ["SBPP"],
  "Trading Co.": ["Trading Co"],
};

/** P&L segment kümesi → ERP segment kümesi (eşlenmeyenler düşer). */
export function erpSegmentsForPnl(pnl: Iterable<string>): Set<string> {
  const out = new Set<string>();
  for (const s of pnl) for (const e of PNL_TO_ERP_SEGMENTS[s] ?? []) out.add(e);
  return out;
}
