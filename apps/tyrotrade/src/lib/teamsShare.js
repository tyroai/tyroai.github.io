/**
 * ═══════════════════════════════════════════════════════════════════════
 *  TEAMS'TE GÖNDER — derin bağlantı kuralı
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Kaynak: Microsoft Learn, "Deep link to a Teams chat" (2026-09-23'te
 * okundu). Sözleşme TAHMİN EDİLMEDİ, dokümandan alındı:
 *
 *   https://teams.microsoft.com/l/chat/0/0?users=<upn>&message=<metin>
 *
 *   users    — katılımcıların UPN listesi (virgülle). Dokümanda opsiyonel
 *              DİYE İŞARETLİ DEĞİL; `topicName` ve `message` açıkça
 *              "optional" yazıyor, `users` yazmıyor.
 *   message  — opsiyonel; kişinin YAZI KUTUSUNA düşer.
 *
 * ⚠️ **BU YÜZDEN ALICI BİZDE SEÇİLİR, WHATSAPP'TAKİ GİBİ ORADA DEĞİL.**
 * `wa.me/?text=` alıcısız açılıp seçimi WhatsApp'a bırakıyor; Teams'in
 * belgelenmiş karşılığı yok. Alıcısız bir adres uydurmak (`users=`) bu
 * deponun defalarca yazdığı hatanın ta kendisi olurdu — sessizce boş bir
 * ekran açan bir düğme. Seçici zaten elde: `RecipientField` +
 * `useRecentPeople`, posta kutusunun kullandığı tarifin aynısı.
 *
 * ⚠️ **MESAJ KENDİLİĞİNDEN GİTMEZ** ve bu dokümanda yazılı: *"The deep
 * link provided only loads the message into the chat text box … To send
 * the message, you must either select the Send button or select Enter."*
 * Kutu bunu kullanıcıya da söyler — yazmasaydık kişi mesajı gitti sanıp
 * Teams'i kapatırdı.
 *
 * ⚠️ **WINDOWS'TA DERİN BAĞLANTI TAVANI 2048 KARAKTER** — Learn'ün kendi
 * cümlesi: *"In Microsoft Windows, Teams can't handle deep links
 * exceeding 2048 characters due to the INTERNET_MAX_URL_LENGTH limit in
 * Windows ShellExecuteEx API."* WhatsApp'ın ~3000'inden DÜŞÜK; ayrı bir
 * sabit yazılmasının sebebi bu — tek sınır yazmak Windows'ta sessizce
 * açılmayan bir bağlantı demekti.
 *
 * ⚠️ **UZUN MESAJ KIRPILMAZ.** WhatsApp düğmesinde verilen kararın
 * aynısı: kırpıp `…` eklemek, kullanıcının yarısı kesilmiş bir raporu
 * farkına varmadan göndermesi olurdu. Sığmıyorsa metin PANOYA yazılır ve
 * sohbet mesajsız açılır; toast ne yapılacağını söyler.
 */

/** Windows ShellExecuteEx (`INTERNET_MAX_URL_LENGTH`) tavanı. */
export const TEAMS_DEEPLINK_MAX = 2048

const CHAT_BASE = "https://teams.microsoft.com/l/chat/0/0"

/**
 * Alıcı listesinden `users` parametresini kurar.
 *
 * ⚠️ **YALNIZ ADRESİ OLANLAR GİRER.** `RecipientField` ad yazmaya da izin
 * veriyor (`address: ""`); Teams UPN bekliyor ve bir adı UPN yerine
 * yollamak sessizce yanlış kişiye — ya da hiç kimseye — açılmak demek.
 * Çözülemeyenleri çağıran ayrı bildirir.
 */
export function teamsRecipients(people) {
  return (people || []).map((p) => String(p?.address || "").trim()).filter(Boolean)
}

/**
 * Teams sohbet derin bağlantısı. Metin sığmıyorsa `message` HİÇ konmaz ve
 * `truncated: true` döner — çağıran o durumda panoya yazar.
 */
export function buildTeamsChatLink(addresses, text) {
  const users = (addresses || []).join(",")
  const base = `${CHAT_BASE}?users=${encodeURIComponent(users)}`
  const full = `${base}&message=${encodeURIComponent(text || "")}`
  if (full.length <= TEAMS_DEEPLINK_MAX) return { url: full, truncated: false }
  return { url: base, truncated: true }
}
