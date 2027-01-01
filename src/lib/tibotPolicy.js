/**
 * Ticket Talepler — Ticket'teki açık talepler (widget + Self Servis › Talepler sekmesi).
 *
 * Veri bir Power Automate akışından gelir (`lib/tibot/tibotApi.ts`); akış kişiyi Power Platform'un
 * doğruladığı jetondan tanır ve yalnız onun taleplerini döndürür (kimse başkasının listesini
 * isteyemez). Kitle herkes: akışın izni de "oturumlu ve e-postası olan herkes". Akış tek bir
 * Ticket anahtarıyla soruyor; listeler o anahtarın görebildiğiyle sınırlı, kota da ortak
 * (`docs/features/tibot-talepler.md` › Sınır).
 */
/** Ticket sayfası (Self Servis'in Ticket sürümü; salt okunur). */
export const TIBOT_PATH = "/tibot"

export const TIBOT = Object.freeze({
  enabled: true,
  audience: "*",
})
