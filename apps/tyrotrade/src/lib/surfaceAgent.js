import { sameAgentName } from "@/lib/agentName"

// Hangi sayfada sohbet hangi asistanla açılsın.
//
// Sohbetin varsayılanı `agents[0]` — katalogdaki ilk görünür asistan
// (ChatScreen). Bu, hangi sayfada olursanız olun aynı; oysa bir gider
// tablosuna bakarken AI'yı açmanın tek anlamı o tabloyu soracak olmaktır ve
// oradan TYRO Office açılması her seferinde elle asistan değiştirmek demekti.
//
// Ad ile eşleşir, id ile değil: katalog satırının GUID'i dev ve prod
// Dataverse ortamlarında farklı — `chatBus.setPendingAsk`'ın `agent` alanı ve
// `visibility.js`'in varsayılan listesi de aynı sebeple ad üzerinden
// çalışır.
//
// Bu bir VARSAYILANDIR, kilit değil: kullanıcı panel açıkken asistanı
// değiştirebilir; kapatıp aynı sayfada yeniden açınca yine buradaki asistan
// gelir.
const SURFACE_AGENTS = {
  "/fixed-costs": "tyro trader",
}

/** Yolun sahibi asistanın ADI, tanımlı değilse null. */
export function surfaceAgentFor(pathname) {
  if (!pathname) return null
  return SURFACE_AGENTS[pathname] ?? null
}

/**
 * UYGULAMANIN VARSAYILAN ASİSTANI — listenin başında duran.
 *
 * Sohbet `agents[0]`ı seçiyor ve o sıra katalogdan (Dataverse) geliyordu;
 * yani hangi asistanın varsayılan olacağını tyro launcher'ının satır sırası
 * belirliyordu. Bu uygulamanın işi ticaret, varsayılanı da TYRO Trader
 * olmalı (istek üzerine, 2026-08-31).
 *
 * Ad ile eşleşir, id ile DEĞİL: katalog satırının GUID'i ortamlar arasında
 * farklı (aynı kural `SURFACE_AGENTS`te ve `promptCatalogue.js`te de var).
 *
 * ⚠️ KULLANICININ SIRASI EZİLMEZ. Bu yalnızca /settings'te elle bir sıra
 * KURULMAMIŞKEN uygulanır; kullanıcı sürükleyip kendi sırasını yaptıysa
 * onunki geçerlidir — aksi hâlde her açılışta seçimi geri alınırdı.
 */
export const DEFAULT_AGENT_NAME = "tyro trader"

/** Varsayılan asistanı listenin başına alır. Bulunamazsa dizi aynen döner. */
export function hoistDefaultAgent(agents) {
  if (!Array.isArray(agents) || agents.length < 2) return agents
  const i = agents.findIndex(
    (a) => sameAgentName(a?.name, DEFAULT_AGENT_NAME),
  )
  if (i <= 0) return agents
  const next = agents.slice()
  next.unshift(next.splice(i, 1)[0])
  return next
}
