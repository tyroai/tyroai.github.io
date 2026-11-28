/**
 * Sohbet için hazır istem (prompt) kataloğu.
 *
 * İki yüzeyi besler: boş sohbetteki başlangıç çipleri ve İstem Laboratuvarı
 * (composer'daki ampul düğmesinin açtığı pencere).
 *
 * ÜÇ KARAR, üçü de bilinçli:
 *
 * 1. **Katalog ASİSTANA göredir.** TYRO Office'e sorulacak şeyle TYRO
 *    Trader'a sorulacak şey aynı değil; ortak bir liste ikisine de yabancı
 *    kalırdı. Eşleşme İSİMLEdir, id ile değil — katalog GUID'i ortamlar
 *    arasında değişiyor (aynı kural `src/lib/surfaceAgent.js`'te de var).
 *    Tanınmayan asistan genel listeye düşer.
 *
 * 2. **Metinler burada, `strings.*.js`'te değil.** O dosyalar arayüz
 *    metinleridir (düğme, başlık, hata); bu bir İÇERİK kataloğu ve satır
 *    sayısı yüzlerce. Aynı ayrım `seedConfig.js` ve `expenseAccounts.ts`'te
 *    de var.
 *
 * 3. **TR ve EN yazılır; RU/AR İngilizceye düşer.** Freight sayfalarının 451
 *    anahtarında verilen kararın aynısı: D365/denizcilik jargonunda makine
 *    çevirisi anlamsız çıkıyor. Yanlış bir Türkçe/Rusça istem, istem
 *    olmamasından kötüdür.
 *
 * Köşeli parantezli yer tutucular (`[proje no]`) doldurulmayı bekler:
 * arayüz istemi composer'a yazar ve İLK yer tutucuyu seçili bırakır, böylece
 * kullanıcı yazmaya başlayınca üzerine yazar.
 */

/**
 * Katalog TEMBEL yüklenir.
 *
 * 75 istem × dört alan, ölçüldü: giriş paketine ~12 KB gzip ekliyor ve o paketi
 * uygulamayı açan HERKES indiriyor — oysa istemler yalnızca sohbete girildiğinde
 * görünüyor. İlk okuma boş döner, katalog inince tüketiciler yeniden çizilir.
 */
let CATALOGUE = null
let loading = null
const listeners = new Set()

function loadCatalogue() {
  if (CATALOGUE) return Promise.resolve(CATALOGUE)
  loading ??= import("@/data/promptCatalogue")
    .then((m) => {
      CATALOGUE = m.PROMPT_CATALOGUE
      listeners.forEach((fn) => fn())
      return CATALOGUE
    })
    .catch((err) => {
      // Başarısızlık saklanmaz: bir kerelik ağ hatası, istem listesini sekme
      // boyunca kapalı tutmasın.
      loading = null
      throw err
    })
  return loading
}

/** Katalog geldiğinde haber verir; `useSyncExternalStore` için abone kancası. */
export function subscribeCatalogue(fn) {
  listeners.add(fn)
  void loadCatalogue().catch(() => {})
  return () => listeners.delete(fn)
}

const EMPTY = { topics: [], starters: [] }

/** Yer tutucu deseni — arayüz ilkini seçmek için kullanır. */
export const PLACEHOLDER_RE = /\[[^\]]+\]/

/**
 * Asistan adından katalog anahtarına. Ad KÜÇÜK HARFE indirilip aranır ve
 * "içeriyor mu" diye bakılır: katalogda "TYRO Trader" da olabiliyor
 * "tyro trader agent" da.
 */
const AGENT_KEYS = [
  { match: "office", key: "office" },
  { match: "trader", key: "trader" },
]

export function promptKeyForAgent(agentName) {
  const n = (agentName ?? "").toLowerCase()
  return AGENT_KEYS.find((a) => n.includes(a.match))?.key ?? "general"
}

/* ─────────── Katalog ─────────── */

/* İçerik ayrı dosyada (`promptCatalogue.js`): bu dosya mantık, o dosya metin. */

/**
 * Seçili dile göre düzleştirilmiş katalog.
 *
 * `tr` dışındaki her dil İngilizceye düşer (yukarıdaki 3. karar).
 */
export function getPrompts(agentName, locale) {
  if (!CATALOGUE) return EMPTY
  const cat = CATALOGUE[promptKeyForAgent(agentName)] ?? CATALOGUE.general
  const tr = locale === "tr"
  const pick = (o, field) => (tr ? o[`${field}Tr`] : o[`${field}En`]) ?? o[`${field}En`] ?? ""
  return {
    topics: cat.topics.map((topic) => ({
      id: topic.id,
      label: pick(topic, "label"),
      blurb: pick(topic, "blurb"),
      iconHint: topic.iconHint,
      // Katalogda duruyor ama sohbetin şeridinde çizilmiyor — süzgeç
      // `PromptStarters`ta, gerekçe katalogda.
      labOnly: topic.labOnly === true,
      prompts: topic.prompts.map((p, i) => ({
        id: `${topic.id}-${i}`,
        title: pick(p, "title"),
        text: pick(p, "text"),
      })),
    })),
    starters: cat.starters.map((s, i) => ({
      id: `starter-${i}`,
      title: pick(s, "title"),
      text: pick(s, "text"),
      iconHint: s.iconHint,
    })),
  }
}
