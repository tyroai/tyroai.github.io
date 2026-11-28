// Jargon → sözlük kimliği (`cbot.term.<kimlik>`). `Term` eksik anahtarda sessizce düz metne döner;
// bu yüzden kimlikler tek yerde durur ve birim testi her birinin açıklamasını sözlükte arar.

/** Katılımcı grubu → terim (tabloda satır adı). Grafik göstergesi dizge ister, terim taşıyamaz. */
export const GROUP_TERM = {
  prod: "cotProducerMerchant",
  swap: "cotSwapDealers",
  mm: "cotManagedMoney",
  other: "cotOtherReportables",
}

/** Rapor tabanı → terim (kartın bağlam satırında ad olarak, seçicide yerel ipucu olarak). */
export const BASIS_TERM = { futures: "cotFuturesOnly", combined: "cotCombined" }

/** Sütun anahtarı → terim; yalnız tanıdık olmayan başlıklar (ilk geçtiği yerde). */
export const COLUMN_TERM = { long: "cotLong", short: "cotShort", net: "cotNet", share: "cotNetShare" }

export const OI_TERM = "cotOpenInterest"
