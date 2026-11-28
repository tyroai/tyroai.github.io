/**
 * ═══════════════════════════════════════════════════════════════════════
 *  SICAK BAŞLANGIÇ (warm start) — özelliğin TEK KUMANDA NOKTASI
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Özelliğin tamamı `warmStart` adıyla greplenir:
 *     grep -rin "warmstart" src/
 *
 * Parçalar: bu dosya (politika + tetikleyici), `src/lib/warmStart.js`
 * (mekanizma), `AgentSelect`teki `WarmDot` (gösterge), `ChatScreen`in
 * `takeWarmConversation` devralması, `copilot.js`teki `prewarmToken`.
 *
 * ── İKİ İŞLEM, İKİSİ DE TEK SATIR ──────────────────────────────────────
 *
 *   GERİ ALMAK   →  enabled: false
 *                   Hiçbir şey ısınmaz, nokta çizilmez, ChatScreen
 *                   devralacak bir şey bulamaz ve bugünkü yoluna düşer.
 *                   Başka hiçbir dosyaya dokunmak gerekmez.
 *
 *   DARALTMAK    →  audience: "admins" ya da [ "personId", … ]
 *                   (bugünkü hâl "*" — kütükte tanınan herkes)
 *
 * Isıtma bir hızlanmaysa herkes için hızlanmadır; kişiye özel bir yol
 * kimsenin bakmadığı ikinci bir kod dalı bırakır — `constants.js`'te bir
 * zamanlar bunun aynısı vardı ve kaldırıldı. Bu yüzden kapı 2026-08-29'da
 * tek kullanıcıdan YÖNETİCİLERE, 2026-09-08'de de (istek üzerine) HERKESE
 * açıldı.
 */
export const WARM_START = {
  /** Ana şalter. `false` → özellik tamamen yok sayılır. */
  enabled: true,
  /**
   * Kimde çalışsın:
   *
   *   "admins"    → kütükteki YÖNETİCİLER (13 kişi)
   *   "*"         → kütükte tanınan herkes (bugünkü hâl)
   *   [ "id", … ] → yalnız bu `PersonId`ler
   *
   * Liste hâlinde `personId` ile eşleşir, ham UPN ile DEĞİL: kütük anahtarı
   * `PersonId` tipiyle DERLEME anında denetleniyor, yazım hatası
   * `npm run typecheck`te düşer. Ham bir dize karşılaştırması sessizce hiç
   * eşleşmezdi.
   */
  // 2026-09-08'de istek üzerine "admins" → "*". Gerekçe 2026-08-29'da zaten
  // yazılıydı: ısıtma bir hızlanmaysa herkes için hızlanmadır ve kişiye özel
  // bir yol kimsenin bakmadığı ikinci bir kod dalı bırakır. Yönetici turunda
  // kalite sorunu çıkmadı.
  audience: "*",
  /**
   * Hangi asistanlar ısınsın.
   *
   *   "*"        → /settings'te ETKİN olan asistanlar (varsayılan)
   *   [ "ad", … ] → yalnız bu adlar (ADLA eşleşir, id ile değil — katalog
   *                 GUID'i ortamlar arasında değişiyor; aynı kural
   *                 `surfaceAgent.js` ve `promptCatalogue.js`'te de yazılı)
   *
   * `"*"` istek üzerine varsayılan oldu (2026-08-29): elle iki ad yazmak,
   * kullanıcı /settings'ten bir asistanı açıp kapattığında ısıtmanın
   * sessizce yanlış listeyi ısıtması demekti. Artık tek doğruluk kaynağı
   * kullanıcının kendi seçimi (`ConfigProvider`ın `agents`i — sıra da
   * oradan gelir).
   */
  // 2026-09-08, istek üzerine: YALNIZ TYRO Trader. Ölçüldü — o gün 27
  // ısıtma turunun 26'sı devralınmadan çöpe gitti; sebebi her açılışta üç
  // asistanın birden ısıtılması ve kullanıcının bir tanesini kullanmasıydı.
  // Adla eşleşir, id ile değil (katalog GUID'i ortamlar arasında değişiyor).
  agents: ["tyro trader"],
  /**
   * ⚠️ ISITILACAK AZAMİ ASİSTAN — maliyet freni.
   *
   * Her ısıtma BİR konuşma açar ve (Aşama 3 açıksa) BİR tur harcar. Kapı
   * "etkin olanlar" olduğu için /settings'ten beş asistan açan biri farkında
   * olmadan beş konuşma + beş tur ödetirdi. Sıra kullanıcının kendi
   * sıralaması, yani ilk N = onun en üste koyduğu N asistan.
   *
   * Bugünkü varsayılan seçim zaten iki asistan (TYRO Trader + TYRO Office),
   * yani bu fren şu an hiçbir şeyi kesmiyor — ileride kesmesin diye var.
   */
  maxAgents: 1,
  /**
   * AŞAMA 3 — ısıtma TURU. Kapatmak `warmTurn: false` (Aşama 1-2 kalır).
   *
   * Neden ayrı bir şalter: Aşama 1-2 ajanla hiç konuşmuyor, bedeli yok.
   * Aşama 3 ise GERÇEK bir tur — konuşma geçmişine giriyor, Copilot Studio
   * transcript'inde görünüyor ve mesaj kotasından düşüyor. İkisini tek
   * şaltere bağlamak, ucuz olanı pahalı olanla birlikte kapatmak olurdu.
   *
   * ⚠️ **2026-09-11: BU BAYRAK BİR KEZ SUÇLANDI VE AKLANDI — ÖLÇÜM
   * GEÇERSİZDİ.** Belirti: ajan HTML dosyası üretmek yerine kodu sohbete
   * metin olarak yazıyor. Üç tur "her turda tek şalter" diye ölçüldü ve
   * üçüncü turda bu bayrak suçlu ilan edildi. Sonra kullanıcı, bayrak HÂLÂ
   * AÇIKKEN *".html dosya ver"* yazdı ve dosya GELDİ. Yani suçlu bu bayrak
   * değil.
   *
   * Gerçek değişken İSTEMİN KENDİSİYDİ:
   *
   *   | istem                      | sonuç |
   *   |----------------------------|-------|
   *   | "bunu html DOSYASI olarak ver" | dosya |
   *   | "html DOSYA olarak ver bunu"   | dosya |
   *   | "html olarak ver"              | METİN |
   *   | ".html DOSYA ver"              | dosya |
   *
   * "Dosya" kelimesi geçen her istem dosya üretti, geçmeyen üretmedi.
   * Orkestratör `Code (Preview)`ı ancak çıktı türü DOSYA olarak istendiğinde
   * seçiyor; "html olarak ver" ona bir BİÇİM isteği gibi okunuyor ve model
   * kendi cevabında kodu yazıyor. Microsoft'un kendi tavsiyesi de bu:
   * *"Specify outputs (for example, Return as JSON or Excel or PDF)"*
   * (learn.microsoft.com/microsoft-copilot-studio/code-interpreter-for-prompts).
   *
   * ⚠️ **HATA BENDEYDİ VE KAYDA DEĞER: A/B'DE İSTEM SABİTLENMEDİ.** Şalteri
   * her turda tek tek oynattım ama kullanıcının yazdığı cümleyi kontrol
   * etmedim; üçüncü turda cümle de değişmişti. Kontrol edilmeyen bir
   * değişken varken "tek şalter oynattım" demek ölçümü geçerli yapmıyor.
   * Bu tuzağı bir tur ÖNCE fark edip yazmıştım ("test ekranında 'html dosya
   * olarak ver', uygulamada 'html dashboard olarak ver' — kelime farkı tek
   * başına bu sonucu üretebilir") ve sonra kendi ölçümümde uygulamadım.
   */
  warmTurn: true,
  /**
   * Isıtma turunda ajana giden metin.
   *
   * ⚠️ SELAMLAMA İLE BAŞLAMAZ — 2026-09-08'de istek üzerine iki kez
   * değişti: çıplak "merhaba" → "Merhaba, hangi araçlara…" → bugünkü hâl.
   * İkinci turda ölçüldü: TYRO Trader'ın selamlama KONUSU, "Merhaba," ile
   * başlayan mesajı yakalayıp sabit "Merhaba, Ben TYRO!" cevabını
   * dönüyordu (Office aynı metne gerçek araç listesiyle cevap veriyor —
   * yani sorun metinde değil, o ajanın konu tetikleyicisinde). Isıtma
   * açısından zararsızdı (MCP yine başlıyordu, ölçüldü: init=3) ama metnin
   * selamlamasız hâli hem takılmıyor hem aynı işi görüyor.
   * Isıtmanın tek işi turu ORKESTRATÖRE ulaştırmak (MCP sunucuları ancak
   * orada ayağa kalkıyor) ve "merhaba" tam da bir selamlama KONUSUNUN
   * yakalaması en muhtemel metin: yakalanırsa tur orkestratöre hiç gitmez,
   * init olmaz ve ısıtma sessizce boşa gider — hata vermez, yalnız kazanç
   * sıfırlanır. Yeni metin selamlamayla başlıyor ama bir SORU soruyor, yani
   * smalltalk kalıbına düşmüyor.
   *
   * ⚠️ AĞIR BİR SORGU DA DEĞİL. "Dönem performansı özeti ver" gibi bir
   * metin de işe yarardı ama gerçek araçları çalıştırır: sekme başına,
   * asistan başına 10-40 sn ajan işi ve ERP turu — üstelik cevap
   * saklanmadan çöpe gidiyor. Dahası ısıtma turu Copilot Studio
   * transcript'inde o konuşmanın geçmişinde kalıyor; ağır bir soru,
   * kullanıcının İLK gerçek sorusunun önüne uzun bir cevap koyardı.
   * Ölçülmüştü: Copilot Studio bağlı TÜM MCP sunucularını, o turda gerekip
   * gerekmediğine bakmadan ayağa kaldırıyor — yani hafif bir tur da aynı
   * işi görüyor.
   *
   * ⚠️ Metni değiştirirsen Copilot Studio activity'sinde ısıtma turunda
   * `DynamicServerInitialize` hâlâ çıkıyor mu diye BAK (yöntem
   * CLAUDE.md'de: `conversationtranscript` üzerinde iki `like` filtresi).
   */
  /**
   * ISITMA ROZETİ — "bu cevap ısıtılmış konuşmadan geldi mi?"
   *
   *   false      → hiç çizilmez
   *   "admins"   → yalnız kütükteki yöneticiler (bugünkü hâl)
   *   "*"        → herkes
   *
   * Rozet, ısıtma devralınmış konuşmadaki İLK GERÇEK CEVABIN eylem
   * satırında, kopyala düğmesinin SOLUNDA duran bir ateş glifidir; ölçülen
   * faz süreleri balonunda yazar.
   *
   * ⚠️ 2026-09-09'da `debugShowWarmTurn`un YERİNE geçti. O bayrak ısıtma
   * turunu SOHBETTE iki mesaj olarak çiziyordu ve kullanıcı bunu kaldırmak
   * istedi (haklı olarak: kullanıcının sormadığı bir soruyu dökümüne yazmak
   * konuşmayı yalan söyletir — bayrağın kendi yorumu da bunu diyordu, o
   * yüzden zaten "test bitince false" notuyla girmişti). Aynı bilgi artık
   * mesajın DIŞINDA, bir rozette duruyor: döküm temiz kalıyor, teşhis
   * kayboluyor değil.
   *
   * ⚠️ Neden varsayılan "admins": ısıtma bir HIZLANDIRMADIR, kullanıcının
   * izlemesi gereken bir durum değil — `AgentSelect`teki yeşil nokta tam bu
   * gerekçeyle 2026-09-01'de kaldırılmıştı. Rozet o noktanın geri gelmesi
   * DEĞİL, bir teşhis aracı: "el sıkışma 1,2 sn" satırı bir tüccara hiçbir
   * şey söylemez. Herkese açmak tek satır.
   */
  badge: "admins",
  // ⚠️ **ARAÇ SORUSU KALDIRILDI** (2026-09-11, istek üzerine: "ısıtmayı geri
  // aç ama araç yeteneklerini sormayalım, daha basit — 'Merhaba, ben şu şu,
  // giriş yaptım' gibi bir şey soralım"). Eski metin ajana kendi envanterini
  // saydırıyordu ve bir turda dosya üretmeme şüphelisi olarak görüldü;
  // suçsuz çıktı (bkz. warmTurn'ün yorumu) ama ısıtmanın işi ajana kendini
  // anlattırmak değil, o yüzden metin yine de sadeleşti.
  //
  // ⚠️ **"MERHABA" İLE BAŞLAMAZ — ÖLÇÜLMÜŞ TUZAK.** TYRO Trader'ın selamlama
  // KONUSU "Merhaba," ile başlayan mesajı yakalayıp sabit "Merhaba, Ben
  // TYRO!" cevabını dönüyor; bir konu yakalarsa tur ORKESTRATÖRE HİÇ GİTMEZ,
  // MCP init olmaz ve ısıtma sessizce boşa gider — hata vermez, yalnız kazanç
  // sıfırlanır. Bu yüzden cümle kullanıcının istediği anlamı taşıyor ama
  // selamlama kalıbıyla AÇILMIYOR.
  //
  // ⚠️ **DEĞİŞTİREN DOĞRULAR.** Yöntem CLAUDE.md'de: `conversationtranscript`
  // tablosuna `like` filtresiyle sorulur (blob çekilmez), metin ve
  // `DynamicServerInitialize` birlikte aranır. Kaba ölçüt: taze girişten
  // sonra ilk araç sorusu hızlı geliyorsa init önceden ödenmiştir.
  warmPrompt: "Uygulamaya yeni giriş yaptım, hazırım.",
}
