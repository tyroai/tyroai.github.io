/**
 * Asistan ADININ karşılaştırma anahtarı — katalogdaki adla koddaki ad aynı
 * asistanı anlatıyor mu?
 *
 * ⚠️ KATALOG ADLARI DEĞİŞTİ (2026-10-07): `tyro_launcherapp` satırları
 * "TYRO Trader" / "TYRO Office"tan "Trader" / "Office"e (aynı gün bir tur da
 * "tyroTrader" / "tyroOffice"e) çevrildi. Kod ise asistanı eski adla
 * arıyordu ("tyro trader") ve birebir eşleşme SESSİZCE koptu: "Fatura
 * görseli" sorusu 5 sn bekleyip o an seçili asistana (Office) düştü, Office
 * ERP eklerine erişemediği için "bulunamadı" dedi (sahada bildirildi,
 * 2026-10-09). Sabit Giderler'in varsayılan asistanı, "TYRO'ya sor"
 * düğmeleri ve ısıtma da aynı sebeple çalışmıyordu.
 *
 * Kural: büyük/küçük harf ve boşluk yok sayılır, baştaki marka öneki
 * ("tyro" / "tyro") düşer. "TYRO Trader" · "tyro trader" · "Trader" ·
 * "tyroTrader" aynı anahtara ("trader") iner.
 *
 * ⚠️ Önek düşünce geriye bir şey kalmıyorsa (asistanın adı yalnız "TYRO")
 * ad olduğu gibi kalır — boş anahtar her şeyle eşleşirdi.
 *
 * ⚠️ Asistanı adla aramak zorunlu: katalog GUID'i ortamlar arasında
 * değişiyor (`surfaceAgent.js`). Yeni bir ad karşılaştırması bu dosyadan
 * geçer; elle `toLowerCase() ===` yazmak aynı kırılmayı geri getirir.
 */
export function agentNameKey(name) {
  const key = String(name ?? "").trim().toLowerCase().replace(/\s+/g, "")
  return key.replace(/^(tyro|tyro)/, "") || key
}

/** İki ad aynı asistan mı? */
export function sameAgentName(a, b) {
  return agentNameKey(a) === agentNameKey(b)
}
