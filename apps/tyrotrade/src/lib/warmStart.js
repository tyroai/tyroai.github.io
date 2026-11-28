/**
 * Sohbetin ÖN-ISITMASI ve faz ölçümü.
 *
 * ─── NEDEN VAR ───────────────────────────────────────────────────────────
 *
 * `PersistentChat` sohbet GÖRÜNÜR olana kadar `null` döndürüyor (App.jsx),
 * yani sohbete basana kadar hiçbir şey başlamıyor. Bastığın anda şunlar
 * SIRAYLA oluyor ve kullanıcı hepsini bekliyor:
 *
 *   1. Copilot SDK'sı indiriliyor      (177 KB, tembel import)
 *   2. Copilot Studio token'ı alınıyor (MSAL turu)
 *   3. `startConversation` → handshake + selamlama akışı
 *   4. Selamlama kartındaki ilk butonun otomatik gönderimi (tam bir tur)
 *   5. Kullanıcının mesajı — ki `conversationReadyRef` ile 1-4 bitene kadar
 *      BEKLİYOR (ChatScreen)
 *
 * Bu modül 1-3'ü VE MCP init'ini kullanıcı sohbete basmadan ÖNCE ödüyor.
 * 4 (selamlama kartının otomatik gönderimi) ChatScreen'de kalıyor: o turun
 * yanıtı ekranda GÖRÜNEN menü ve akış mantığı (geçici "informative"
 * adımlar, adaptive card'lar, aktivite izi) orada yaşıyor; buraya
 * kopyalamak iki yerde iki farklı sohbet akışı demek olurdu.
 *
 * ─── ISITMA NEDEN İŞE YARIYOR ────────────────────────────────────────────
 *
 * `resumeConversation` var olan bir konuşmaya HİÇ AĞ İSTEĞİ YAPMADAN
 * bağlanıyor (bkz. copilot.js). Yani ısıtılan konuşma, kullanıcı sohbeti
 * açtığında aynen devralınır — yeni bir handshake yapılmaz.
 *
 * ─── MCP INIT'İ NEDEN BİR TUR GEREKTİRİYOR (ÖLÇÜLDÜ) ────────────────────
 *
 * Copilot Studio activity trace'i (2026-08-29, canlı):
 *
 *   kullanıcı mesajı        …572806
 *   Initialize  sales-mcp   …574366   (+1,56 sn)
 *   Confirmation            …575412
 *   ToolsList               …576287
 *   Initialize  finance-mcp …577452   (+1,17 sn)
 *   Confirmation            …578347
 *   ToolsList               …579559
 *   ────────────────────────────────  mesajdan sona 6,75 sn
 *
 * Üç şey okundu ve üçü de bu dosyanın tasarımını belirliyor:
 *
 * 1. Her `DynamicServerInitialize`ın `replyToId`si KULLANICI MESAJININ
 *    id'si — `startConversation`ın değil. Yani el sıkışmayı ödemek bu
 *    maliyeti ÖDEMİYOR; init ancak orkestratöre giden bir tur olunca
 *    tetikleniyor. AŞAMA 3'ün var olma sebebi tam olarak budur.
 * 2. Soru bir GEMİ/ÖDEME sorusuydu ama sales VE finance sunucularının
 *    İKİSİ birden başlatıldı: Copilot Studio o turda hangi aracın
 *    gerekeceğine bakmadan bağlı TÜM MCP sunucularını ayağa kaldırıyor.
 *    Maliyet sunucu sayısıyla doğrusal (~2 sn/sunucu + ~1,2 sn geçiş).
 * 3. Sunucular SERİ başlatılıyor, paralel değil.
 *
 * Konuşma sıcak kaldığı sürece sonraki turlar hızlı (kullanıcı gözlemi).
 * Isıtma o ilk turu kullanıcıdan önce ödüyor.
 *
 * ─── ÖLÇÜM ÖNCE ──────────────────────────────────────────────────────────
 *
 * Hangi saniyenin nereye gittiği TAHMİN değil VERİ olsun diye her faz ayrı
 * ölçülüyor (`getWarmTimings`). Ölçmeden ısıtma tasarlamak, olmayan bir
 * darboğazı optimize etme riskiydi.
 *
 * ─── KAPSAM: ŞİMDİLİK TEK KULLANICI ──────────────────────────────────────
 *
 * Kapı ÇAĞIRANDA (`WarmStart`), burada değil: bu modül saf bir
 * mekanizma, kimin ısıtılacağı bir politika kararı. Isıtma herkes için
 * doğruysa kapıyı kaldırmak tek satır.
 */
import { loadSdk, prewarmToken, startConversation, sendMessage, readConversationId } from "@/lib/copilot"
import { WARM_START } from "@/lib/warmStartPolicy"

/** schemaName → { state, entry, error } */
const warm = new Map()
/** Faz süreleri (ms). Ölçüm sırası bozulmasın diye tek yerde. */
const timings = { sdkMs: null, tokenMs: null, byAgent: {} }
const listeners = new Set()

/**
 * Isıtma turunun beklenme tavanı. Ölçülen tur ~6,75 sn (iki MCP sunucusu);
 * daha fazla sunucu bağlanırsa uzar, o yüzden pay bırakıldı. Tavan bir
 * İPTAL değil, BEKLEMEYİ BIRAKMAdır — istek arka planda sürer.
 */
const WARM_TURN_TIMEOUT_MS = 30_000

/**
 * Isınma durumu — yeşil noktanın okuduğu tek kaynak.
 *
 *   cold    → bu asistan için canlı bir konuşma yok
 *   warming → konuşma kuruluyor
 *   ready   → CANLI bir konuşma var; bir sonraki mesaj el sıkışma ödemez
 *   failed  → denendi, olmadı (sessizce; sohbet yine de normal açılır)
 *
 * ⚠️ `ready` "devralınmayı bekleyen bir kayıt var" DEĞİL, "bu asistanın
 * konuşması CANLI" demektir. İlk sürümde ikisi aynı şeydi ve nokta
 * yapısal olarak görünmezdi: gösterge bestecide yaşıyor, besteci ancak
 * sohbet AÇILINCA çiziliyor, ChatScreen ise açılırken kaydı devralıp
 * SİLİYORDU — yani kullanıcı tam bakacağı anda durum `cold`a düşüyordu.
 * Aynı sebeple kayıtlı bir oturumdan devam eden konuşma da yeşil sayılır:
 * kullanıcı için ikisi aynı gerçek (el sıkışma ödenmeyecek), ve göstergenin
 * anlatması gereken şey bizim hangi yoldan geldiğimiz değil.
 */
export const WARM_COLD = "cold"
export const WARM_WARMING = "warming"
export const WARM_READY = "ready"
export const WARM_FAILED = "failed"

function emit() {
  for (const fn of listeners) {
    try {
      fn()
    } catch {
      /* bir dinleyicinin hatası ötekileri düşürmesin */
    }
  }
}

/** Yeşil noktanın abonesi. Dönüş değeri aboneliği bırakır. */
export function subscribeWarm(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

export function getWarmState(schemaName) {
  if (!schemaName || schemaName === "agent-id") return WARM_COLD
  return warm.get(schemaName)?.state ?? WARM_COLD
}

/** Ölçülen faz süreleri — teşhis panelinin ve konsol dökümünün kaynağı. */
export function getWarmTimings() {
  return { ...timings, byAgent: { ...timings.byAgent } }
}

/**
 * AŞAMA 1 — taşıma katmanı. Ajanla KONUŞULMAZ.
 *
 * Yalnızca SDK modülü ve Copilot Studio erişim belirteci. Konuşma açılmaz,
 * tur harcanmaz, ajan geçmişine hiçbir şey yazılmaz — yani bu adımın
 * kullanıcıya görünen tek etkisi sohbetin daha hızlı açılması.
 *
 * Token SESSİZ alınır ve başarısızlık YUTULUR: `getToken()`in popup dalı
 * bilinçli olarak burada YOK. Kullanıcı bir düğmeye basmadan açılan bir
 * oturum penceresi, ısıtmanın kazandırdığı saniyelerden çok daha pahalıdır.
 */
let transportPromise = null
export function prewarmTransport() {
  transportPromise ??= (async () => {
    const t0 = performance.now()
    try {
      await loadSdk()
    } catch {
      transportPromise = null
      return false
    }
    timings.sdkMs = Math.round(performance.now() - t0)
    const t1 = performance.now()
    const ok = await prewarmToken()
    timings.tokenMs = ok ? Math.round(performance.now() - t1) : null
    emit()
    return ok
  })()
  return transportPromise
}

/**
 * AŞAMA 2 — konuşmayı kur ve selamlamayı sakla.
 *
 * Selamlama ekranda GÖSTERİLECEK bir mesaj, o yüzden atılmaz: ChatScreen
 * devraldığında aynen basar. Geçici ("informative") parçalar SAKLANMAZ —
 * onlar bir ilerleme anlatımı ve geçmişe ait bir anlatımı sonradan
 * göstermek yanıltıcı olurdu.
 *
 * Aynı agent için ikinci çağrı hiçbir şey yapmaz: konuşma açmak bir yan
 * etkidir ve iki kez açmak iki konuşma demektir.
 */
export function prewarmConversation(schemaName) {
  if (!schemaName || schemaName === "agent-id") return Promise.resolve(false)
  const existing = warm.get(schemaName)
  // ⚠️ YALNIZ SÜREN YA DA DEVRALINMAMIŞ BİR ISITMA ENGELLER (2026-09-29).
  // Eskiden `READY` olan her kayıt yeni ısıtmayı engelliyordu — devralınıp
  // BOŞALMIŞ olanı da. Sonuç: sayfa açılışındaki ilk ısıtma kullanıldıktan
  // sonra "Yeni sohbet" hep soğuk başlıyordu (bkz. aşağıdaki YEDEK ISITMA).
  if (existing && (existing.state === WARM_WARMING || existing.entry)) {
    return existing.promise ?? Promise.resolve(true)
  }

  // ⚠️ KAYIT ÖNCE, SÖZ SONRA. Async IIFE ilk `await`e kadar SENKRON
  // çalışıyor; kaydı sonra koymak, gövdenin `warm.get()` ile henüz var
  // olmayan bir kaydı okumasına dayanan sessiz bir yarış bırakırdı.
  const rec = { state: WARM_WARMING, entry: null, error: null, promise: null }
  warm.set(schemaName, rec)
  emit()

  const run = (async () => {
    await prewarmTransport()
    const t0 = performance.now()
    const greeting = { text: "", attachments: [], suggestedActions: [] }
    try {
      for await (const chunk of startConversation(schemaName)) {
        if (chunk.done) {
          const client = chunk.client
          const conversationId = chunk.conversationId ?? readConversationId(client)
          const handshakeMs = Math.round(performance.now() - t0)
          timings.byAgent[schemaName] = { handshakeMs, warmTurnMs: null }

          // ── AŞAMA 3: ısıtma turu ──
          // Kayıt HÂLÂ `warming`: tur bitene kadar devralınamaz. Aksi hâlde
          // ChatScreen aynı konuşmaya ikinci bir tur gönderir ve Copilot
          // "Sohbet durduruldu" ile düşer. Bu arada kullanıcı sohbeti
          // açarsa kendi konuşmasını kurar; ısıtılan konuşma boşa gider ama
          // YANLIŞ bir şey olmaz — güvenli yön budur.
          if (WARM_START.warmTurn && WARM_START.warmPrompt) {
            const t1 = performance.now()
            try {
              // Akış SONUNA KADAR tüketilir ve HİÇBİR ŞEY saklanmaz: bu
              // turun cevabı ekranda görünmeyecek. Yarıda bırakmak
              // konuşmayı yarım turla bırakırdı.
              //
              // ⚠️ ZAMAN AŞIMI ŞART: akış asılı kalırsa (`client.ts`te
              // AbortSignal yok, uçmuş bir istek gerçekten iptal
              // edilemiyor) kayıt sonsuza dek `warming`de kalır — nokta
              // sürekli nabız atar ve konuşma HİÇ devralınamaz, yani zaten
              // ödenmiş el sıkışma da boşa gider. Süre dolunca turu
              // BEKLEMEYİ bırakırız; tur arka planda bitse de bitmese de
              // konuşma canlıdır ve devir hâlâ kazançtır.
              // ⚠️ Cevap HİÇBİR YERDE SAKLANMAZ. Bir tur `debugShowWarmTurn`
              // için son metin tutuluyordu ve o bayrak kalktı (bkz.
              // warmStartPolicy `badge`); rozet yalnız SÜRE gösteriyor, metin
              // değil — kullanıcının sormadığı bir sorunun cevabı ekranda
              // durmamalı.
              const drain = (async () => {
                for await (const chunk of sendMessage(client, WARM_START.warmPrompt)) {
                  void chunk
                }
              })()
              await Promise.race([
                drain,
                new Promise((_, reject) =>
                  setTimeout(() => reject(new Error("warm turn timeout")), WARM_TURN_TIMEOUT_MS),
                ),
              ])
              timings.byAgent[schemaName].warmTurnMs = Math.round(performance.now() - t1)
            } catch (err) {
              // Tur düştü ama KONUŞMA CANLI: el sıkışma ödendi ve devir
              // hâlâ kazanç. `warmTurnMs` null kalır, yani ölçüm turun
              // tamamlanmadığını söyler — dot "canlı" der, "MCP hazır"
              // demez (bkz. WARM_READY tanımı).
              console.debug("[warmStart] warm turn failed:", err)
            }
          }

          rec.state = WARM_READY
          rec.entry = {
            client,
            conversationId,
            greeting,
            // Rozetin ölçüsü. HER ZAMAN doldurulur — iki sayı, metin yok;
            // rozetin çizilip çizilmeyeceğine politika (`WARM_START.badge`)
            // ve ChatScreen karar verir, mekanizma değil.
            //
            // ⚠️ `warmTurnMs` NULL KALABİLİR: tur zaman aşımına uğradıysa
            // konuşma yine canlıdır ve devir hâlâ kazançtır, ama MCP'lerin
            // başlatılıp başlatılmadığını BİLMİYORUZ. Rozet o durumda süre
            // yazmaz — bilinmeyen bir sayıyı "0,0 sn" diye basmak, araç
            // izinde kaçındığımız yalanın aynısı olurdu.
            warm: {
              handshakeMs,
              warmTurnMs: timings.byAgent[schemaName]?.warmTurnMs ?? null,
            },
          }
          emit()
          return true
        }
        if (chunk.transient) continue
        greeting.text = chunk.text
        greeting.attachments = chunk.attachments || []
        greeting.suggestedActions = chunk.suggestedActions || []
      }
      // Akış `done` görmeden bitti: elde devralınacak bir client yok.
      throw new Error("startConversation ended without a client")
    } catch (err) {
      rec.state = WARM_FAILED
      rec.error = err
      // Sessiz: ısıtma bir HIZLANDIRMA, bir özellik değil. Başarısızlığı
      // kullanıcıya söylemek, hiç olmayan bir şeyin bozulduğunu söylemektir;
      // sohbet açıldığında normal yolundan kurulur.
      console.debug("[warmStart] prewarm failed:", err)
      emit()
      return false
    }
  })()

  rec.promise = run
  return run
}

/**
 * Isıtılmış konuşmayı DEVRAL — okur ve kaydı düşürür.
 *
 * Tek seferlik: aynı client'ı iki ChatScreen örneğine vermek, ikisinin aynı
 * konuşmaya çakışan tur göndermesi demek olurdu (ChatScreen'in `gen`
 * muhafızının tam olarak önlediği şey).
 */
/**
 * ISITMA SÜRERKEN AÇILAN SOHBET İÇİN SINIRLI BEKLEME.
 *
 * ⚠️ ÖLÇÜLMÜŞ HATA (2026-09-08): ısıtma turu medyan 16,5 sn sürüyor ve
 * kayıt o süre boyunca `warming`; `takeWarmConversation` bu durumda `null`
 * döndüğü için ChatScreen SIFIRDAN yeni bir konuşma kuruyordu. Sonuç: hem
 * ısıtma çöpe gidiyor hem kullanıcı MCP başlatmasını (~8 sn) yeniden
 * ödüyordu. O gün 27 ısıtmanın yalnız 1'i devralınmıştı.
 *
 * Bu yüzden ısınma SÜRÜYORSA kısa bir süre beklenir. Bekleme TAVANLI ve
 * kısa: ısınma bitmek üzereyse devralmak her zaman kârlı, ama uzun bir
 * beklemenin sonunda sıfırdan kurmak zorunda kalmak, kullanıcıyı iki kez
 * bekletmek olurdu.
 *
 * `null` dönerse çağıran bugünkü yolunu izler — yani bu fonksiyon hiçbir
 * durumda akışı KIRMAZ.
 */
export async function awaitWarmConversation(schemaName, timeoutMs) {
  const ready = takeWarmConversation(schemaName)
  if (ready) return ready
  const rec = warm.get(schemaName)
  if (!rec || rec.state !== WARM_WARMING || !rec.promise) return null
  await Promise.race([rec.promise, new Promise((r) => setTimeout(r, timeoutMs))])
  return takeWarmConversation(schemaName)
}

export function takeWarmConversation(schemaName) {
  const rec = warm.get(schemaName)
  if (!rec || rec.state !== WARM_READY || !rec.entry) return null
  // Kayıt SİLİNMEZ, yalnız devir konusu boşaltılır: konuşma devralındıktan
  // sonra da CANLIdır ve gösterge bunu söylemeye devam etmeli. Silmek,
  // noktanın tam bakılacağı anda sönmesi demekti.
  const entry = rec.entry
  rec.entry = null
  emit()
  return entry
}

/**
 * "Bu asistanın konuşması artık canlı" — ChatScreen bildirir.
 *
 * Üç yoldan da çağrılır (ısıtılmışı devralma · kayıtlı oturumu sürdürme ·
 * sıfırdan kurma), çünkü kullanıcı için üçü aynı sonuç. Isıtma HİÇ
 * çalışmamış olsa bile (ör. kayıtlı oturum vardı, ısıtma bilinçli olarak
 * atlandı) gösterge doğruyu söylemek zorunda.
 */
export function markConversationLive(schemaName) {
  if (!schemaName || schemaName === "agent-id") return
  const rec = warm.get(schemaName)
  if (rec) {
    // ⚠️ SÜREN BİR ISITMAYA DOKUNMA (2026-09-29). Kayıt `warming` iken onu
    // `ready`ye çevirmek, bir sonraki `awaitWarmConversation`ın beklemeden
    // `null` dönmesine yol açıyordu (entry henüz yok) — yani yedek ısıtma
    // tam hazırlanırken "Yeni sohbet" soğuk başlardı. Bu durumu okuyan bir
    // gösterge artık yok (yeşil nokta 2026-09-01'de kalktı); ısıtma bitince
    // kendi durumunu zaten yazıyor.
    if (rec.state === WARM_READY || rec.state === WARM_WARMING) return
    rec.state = WARM_READY
  } else {
    warm.set(schemaName, { state: WARM_READY, entry: null, error: null, promise: null })
  }
  emit()
}

/**
 * Konuşma öldü/sıfırlandı — gösterge yalan söylemesin.
 *
 * `initConversation`ın BAŞINDA çağrılır: o noktada eski konuşma bırakılmış,
 * yenisi henüz kurulmamıştır ve arada yanan yeşil bir nokta, ödenmemiş bir
 * el sıkışmayı ödenmiş gibi gösterirdi.
 */
export function markConversationCold(schemaName) {
  if (!schemaName) return
  const rec = warm.get(schemaName)
  if (!rec) return
  // Isıtma HÂLÂ sürüyorsa dokunma: onun kendi sözü var ve bitince kendi
  // durumunu yazacak.
  if (rec.state === WARM_WARMING) return
  // ⚠️ DEVRALINMAMIŞ BİR ISITMAYI SİLME — bu satır olmadan özellik HİÇ
  // çalışmıyordu. `initConversation` en başta bu fonksiyonu çağırıyor;
  // ısınma bitmişse (READY + entry) kayıt siliniyor ve birkaç satır sonraki
  // `takeWarmConversation` boş dönüyordu, yani ISITMA TAM DA BAŞARILI
  // OLDUĞUNDA çöpe gidiyordu. Hata görünmüyordu çünkü sıfırdan kurulan
  // konuşma `markConversationLive` ile noktayı yine yeşile çeviriyor.
  //
  // Kural: `entry` duruyorsa o konuşma HÂLÂ canlı ve HÂLÂ devralınabilir;
  // "soğuk" bilgisi ChatScreen'in bıraktığı konuşmaya aittir, ısıtılana
  // değil.
  if (rec.entry) return
  warm.delete(schemaName)
  emit()
}

// ── YEDEK ISITMA (2026-09-29) ───────────────────────────────────────────────
//
// ⚠️ ÖLÇÜLDÜ (09.09–29.09, Trader'ın 159 gerçek soru içeren konuşması):
// ısıtılmış konuşmayı devralan ilk soru araç dışında medyan 9 sn sürüyor,
// ısıtmasız başlayan 18 sn (p90 28). Isıtmasız 64 yeni konuşmanın 31'inde aynı
// kullanıcının bir önceki konuşması da ısıtmasızdı ya da ısıtması zaten
// kullanılmıştı — yani sayfa açılışındaki TEK ısıtma harcandıktan sonra her
// "Yeni sohbet" MCP başlatmasını kullanıcıya yeniden ödetiyordu.
//
// Kural: kullanıcı bir konuşmada İLK sorusunu gönderince (ilgi gösterdi —
// hiç sormayan oturum yedek üretmez), bir sonraki yeni sohbet için arka
// planda bir konuşma daha ısıtılır. Yalnız politikanın seçtiği asistanlar
// (`markWarmEligible`, WarmStart çağırır), sayfa başına `MAX_SPARES`
// ile sınırlı: her ısıtma Copilot'ta bir konuşma ve bir tur demek.
//
// Gecikme (`SPARE_DELAY_MS`) kullanıcının o anki turuyla yarışmasın diye:
// yedeğin ısıtma turu MCP başlatıyor ve aynı sunuculara gidiyor.
const eligible = new Set()
const spareTimers = new Map()
let sparesStarted = 0
const SPARE_DELAY_MS = 20_000
const MAX_SPARES = 4

/** Bu asistan ısıtma politikasınca seçildi — yedek ısıtmaya uygun. */
export function markWarmEligible(schemaName) {
  if (!schemaName || schemaName === "agent-id") return
  eligible.add(schemaName)
}

/**
 * Bir sonraki "Yeni sohbet" için yedek bir konuşma ısıt (gecikmeli, tek
 * seferlik). Süren ya da devralınmamış bir ısıtma varsa hiçbir şey yapmaz —
 * elde zaten hazır bir konuşma var demektir.
 */
export function requestSpareWarm(schemaName) {
  if (!eligible.has(schemaName) || spareTimers.has(schemaName)) return
  if (sparesStarted >= MAX_SPARES) return
  const busy = (rec) => rec && (rec.state === WARM_WARMING || rec.entry)
  if (busy(warm.get(schemaName))) return
  const id = setTimeout(() => {
    spareTimers.delete(schemaName)
    // Gecikme boyunca durum değişmiş olabilir: çıkış yapıldı (uygunluk
    // silindi) ya da başka bir yol ısıtmayı zaten başlattı.
    if (!eligible.has(schemaName) || busy(warm.get(schemaName))) return
    sparesStarted += 1
    prewarmConversation(schemaName)
  }, SPARE_DELAY_MS)
  spareTimers.set(schemaName, id)
}

/** Çıkışta her şey düşer: konuşma kimliği ve client başka bir kullanıcıya
 *  devredilemez. `msal.js`'in LOGOUT zincirinden çağrılır. */
export function clearWarmCache() {
  warm.clear()
  eligible.clear()
  for (const id of spareTimers.values()) clearTimeout(id)
  spareTimers.clear()
  sparesStarted = 0
  transportPromise = null
  timings.sdkMs = null
  timings.tokenMs = null
  timings.byAgent = {}
  emit()
}
