/**
 * ═══════════════════════════════════════════════════════════════════════
 *  UYARILAR — özelliğin TEK KUMANDA NOKTASI
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Özelliğin tamamı tek adla greplenir: `grep -rin "alert" src/`.
 * `warmStartPolicy.js` ve `toolTracePolicy.js` ile aynı desen — politika
 * (kim, hangi kural, açık mı) mekanizmadan AYRI dosyada, çünkü biri
 * değişince öteki okunmak zorunda kalmasın.
 *
 * | İşlem | Değişiklik |
 * |---|---|
 * | Tümünü kapat | `enabled: false` |
 * | Tek kuralı kapat | `rules["…"].enabled = false` |
 * | Pencereyi sustur, sayfa kalsın | `rules["…"].notify = false` |
 *
 * Kapalıyken hiçbir sorgu atılmaz, pencere açılmaz, rozet çizilmez ve
 * Bildirimler sayfası boş durumunu gösterir — başka dosyaya dokunmak
 * gerekmez.
 */
export const ALERTS = {
  /** Ana şalter. */
  enabled: true,

  /**
   * ⚠️ **PENCEREDE EN FAZLA DÖRT KAYIT.** Bir kullanıcı en çok 4 kanonik
   * merkeze atanmış (ölçüldü: COST_CENTER_ACCESS, 21 merkez / 22 kişi);
   * ama `fixedCostsFull` üyesi ve yönetici 21 merkezin HEPSİNİ görüyor ve
   * kötü bir ayda pencere 21 satıra çıkabilirdi. Aşan sayı alt şeritte
   * yazılır ve sayfaya götürür — Yenilikler penceresindeki kararın aynısı.
   */
  maxInModal: 3,

  /**
   * ⚠️ **ALT SINIR BİR YARGIDIR, ÖLÇÜM DEĞİL** — ve tek satırda değişsin
   * diye burada duruyor. 200 dolarlık bir bütçenin 30 dolar aşılması
   * matematiksel olarak %15'tir ama kimseyi kesmeye değmez: uyarı bir
   * KESİNTİdir ve kesintinin bir bedeli olmalı.
   */
  minAbsUsd: 1000,

  /**
   * ⚠️ **GEÇ GELEN SONUÇ DA PENCEREYE ÇEVRİLİR — AMA YALNIZ BU SÜRE
   * İÇİNDE.** İlk tasarım "sonucu bir sonraki açılışa bırak" diyordu ve
   * sahada ölçüldü: kullanıcı üç kez giriş yaptı, üçünde de uyarıyı
   * göremedi. Sebep zincirleme — hesap girişten ~10-20 sn sonra bitiyor,
   * o sırada çıkış yapılırsa özet hiç yazılmıyor ve "bir sonraki açılış"
   * hiç gelmiyor.
   *
   * Hesap bu süre İÇİNDE biterse pencere o yüklemede açılır: kullanıcı
   * girişten 15 saniye sonra hâlâ ekrana bakıyor, işinin ortasında değil.
   * Süre dolduktan sonra gelen sonuç YALNIZCA rozeti ve sayfayı tazeler —
   * bir modal, kullanıcının çoktan çalışmaya başladığı bir anda
   * açılmamalı.
   */
  showAfterLoadMs: 120_000,

  /**
   * Ayın ilk N gününde GEÇEN ay değerlendirilir. ⚠️ 2026-10-07'den beri 0
   * (istek üzerine: *"içinde bulunduğumuz aya ait aşımları hesaplasın"*) —
   * ekim başında eylül uyarısı ve postası geliyordu. Eski 7'ye dönmek tek
   * satır.
   */
  closingWindowDays: 0,

  /**
   * Anlık görüntünün YAŞI bu süreyi geçerse Bildirimler sayfası onu
   * "bayat" diye NİTELER. Yalnız bir GÖRÜNTÜLEME eşiği — hesabın ne zaman
   * koşacağına `rescanAfterMs` karar verir.
   */
  staleAfterMs: 6 * 60 * 60 * 1000,

  /**
   * Hesap, özet bu süreden TAZE ise atlanır. **0 = her sekmede bir kez
   * yeniden hesapla.**
   *
   * ⚠️ **6 SAATTİ VE SAHADA ÖLÇÜLDÜ Kİ YANLIŞTI** (2026-09-18: aynı
   * ekranda Fixed Costs tablosu HQ - EXECUTIVE MANAGEMENT için
   * gerçekleşen 1.522 / fark (3.201) derken zil paneli 160 / −1.839
   * diyordu; hard refresh de düzeltmiyordu, çünkü özet "taze" sayılıyor
   * ve hesap hiç koşmuyordu).
   *
   * Asimetri yapısaldı: Fixed Costs sayfasının verisi BELLEKTE tutuluyor
   * (`useFixedCosts`), yani her oturumda yeniden çekiliyor; uyarı özeti
   * ise localStorage'da oturumlar arası yaşıyordu. Zil, yanında durduğu
   * tablodan eski olamaz — ikisi aynı soruya iki cevap veriyordu.
   *
   * Bedeli ölçülü ve kabul edilmiş: sekme başına BİR kez ~2-4 sn'lik üç
   * sorgu, `requestIdleCallback` + 1,5 sn gecikmeyle arka planda ve
   * ekranı hiç bloklamadan. Sayfanın kendi taraması da aynı mertebede.
   * Sekme içi tekrar zaten `RAN_KEY` ile engelli, yani "her açılışta"
   * demek "sekme başına bir kez" demek.
   */
  rescanAfterMs: 0,

  /**
   * ⚠️ **GEÇİCİ: DENEME BİLGİ ADRESİ** (2026-09-16, istek üzerine —
   * *"send mail kim bastıysa kendisine mail gitsin ve beni cc de tut
   * şimdilik"*). Uyarı postası FAZ 0'da: gönderen kim olursa olsun posta
   * KENDİ kutusuna gider, bu adres de bilgiye eklenir. Amaç sahadaki ilk
   * postaların gerçekten nasıl göründüğünü tek bir yerden izlemek.
   *
   * ⚠️ **"ŞİMDİLİK" KELİMESİ KURALIN PARÇASI**: deneme bitince bu satır
   * boşaltılır (`""`), başka hiçbir dosyaya dokunmak gerekmez.
   *
   * ⚠️ **GÖNDEREN BU ADRESSE, BİLGİ SATIRI ÇİZİLMEZ** — kişiyi kendi
   * postasına iki kez yazmak Outlook'ta çift satır bırakır.
   *
   * ⚠️ **KUTUDA GÖRÜNÜR VE SİLİNEBİLİR.** Gizli bir alıcı DEĞİL: gönderen
   * kime gittiğini yollamadan ÖNCE okur ve istemezse çipi kaldırır —
   * "kutu gövdeyi düzenletmez ama alıcıyı KULLANICI belirler".
   */
  /**
   * ⚠️ **POSTANIN GÖNDERİCİSİ (From)** — BOŞ: kişinin KENDİ kutusu.
   *
   * İstek (2026-09-17): *"send mail butonuna basan kişinin mailinden
   * gönderilsin."* Yani Graph çağrısı `/me/sendMail`, gönderen düğmeye
   * basan kişi. Kutunun dibindeki cümle de o adresi yazar.
   *
   * ⚠️ **BİR ADRES YAZILIRSA PAYLAŞILAN KUTU YOLUNA GEÇER** ve o yol
   * KODDA HAZIR duruyor: çağrı `/users/<adres>/sendMail` olur, gönderenin
   * adı dipnota yazılır (`alerts.mail.sentBy` — kurumsal bir adresten gelen
   * posta "şirketin tam listesi" diye okunur, oysa tablo hâlâ GÖNDERENİN
   * yetkili olduğu merkezlerle sınırlı) ve ret ayrı bir cümle çizer
   * (`alerts.mail.deniedShared`).
   *
   * **O yol İKİ izin ister** (bir tur `agent@tyrotech.example` ile denendi,
   * 2026-09-16 → 09-17'de geri alındı):
   *
   *   1. **Entra**: `Mail.Send.Shared` DELEGATED izni — kiracıda VERİLDİ
   *      ve `loginRequest`te duruyor, yani bu taraf hazır.
   *   2. **Exchange**: düğmeye basacak HER kişiye o kutuda "Farklı gönder"
   *      (Send As) yetkisi — ⚠️ KODDAN DOĞRULANAMAZ, yalnız gerçek bir
   *      gönderim söyler. Eksikse Graph 403 döner.
   *
   * ⚠️ **SESSİZ YEDEK YOK.** Paylaşılan kutu reddederse kendi kutusuna
   * DÜŞÜLMEZ: gönderen postanın hangi adresten çıktığını bilmek zorunda.
   */
  mailFrom: "",

  mailCc: "",

  rules: {
    /**
     * Sabit Giderler → Bütçe vs Gerçekleşen'de farkı NEGATİF olan merkez.
     *
     * ⚠️ EŞİK YOK, KURAL EKRANIN KENDİSİ. Uyarı kendi eşiğini yazsaydı bu,
     * aynı rakamı yazan YEDİNCİ yüzey olurdu (bkz. CLAUDE.md "ALTI yüzey
     * aynı kolon kümesini yazar") ve ilk ayrışmada kullanıcı hangisine
     * güveneceğini bilemezdi. Uyarı `buildFixedCostsPnl`i ÇAĞIRIR ve
     * `varianceUsd < 0` olan merkezleri alır — sayfanın gösterge kartındaki
     * `overspendCount` ile TAM AYNI hüküm.
     */
    "fixed-costs-overspend": { enabled: true, notify: true },
  },
}

/** Kural açık mı — motor ve sayfa aynı kapıdan geçer. */
export function ruleEnabled(id) {
  return Boolean(ALERTS.enabled && ALERTS.rules[id]?.enabled)
}

/** Kural PENCERE açabilir mi (rozet ve sayfa bundan bağımsız). */
export function ruleNotifies(id) {
  return Boolean(ruleEnabled(id) && ALERTS.rules[id]?.notify)
}
