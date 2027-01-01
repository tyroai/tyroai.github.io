/**
 * ═══════════════════════════════════════════════════════════════════════
 *  KİTLE — bir özelliği KİM görsün (tek eşleştirici + önizleme listesi)
 * ═══════════════════════════════════════════════════════════════════════
 *
 * Deponun politikaları aynı sözlüğü konuşuyor (`WARM_START`,
 * `DAILY_BRIEF`, `FEED`, `MYSPACE`):
 *
 *   "*"          → herkes
 *   "admins"     → yalnız uygulama yöneticileri (Güvenlik › Yetkiler'de Yönetici işaretli;
 *                  `"appAdmins"` ile aynı), KATI `=== true`. Entra grubuna bakmaz.
 *   [ "upn", … ] → yalnız bu kullanıcılar; listede "admins" de varsa yöneticiler + bu kullanıcılar
 *
 * ⚠️ **LİSTE UPN İLE EŞLEŞİR, POSTA ADRESİYLE DEĞİL.** MSAL `username`i
 * UPN'dir; TYRO'de ikisi aynı şey değil (801 aktif kullanıcının 237'sinde
 * farklı — `lib/authorizations.js`). Posta adresiyle yazılmış bir liste
 * yabancı iştirakleri sessizce kapıda bırakırdı. Karşılaştırma büyük/küçük
 * harf duyarsız, boşluklar kırpılır.
 *
 * ⚠️ **YAPRAK MODÜL — hiçbir şey import etmez.** Politikalar bu listeyi
 * okuyor, erişim modülü (`lib/pageAccess.js`) de politikaları; buradan bir
 * politika import edilseydi döngü kurulur ve `const` bir liste modül
 * yüklenirken TDZ ile düşerdi.
 */

/*
 * Kişi listesi (`[ "upn", … ]`) yalnız geçici önizleme için: liste pakete düz metin girer ve
 * herkes indirebilir. Kalıcı daraltma "admins" (Güvenlik › Yetkiler) ile yapılır.
 */

const norm = (v) =>
  String(v ?? "")
    .trim()
    .toLowerCase()

/**
 * Bu kitle bu kişiyi kapsıyor mu. Her zaman boolean — FAIL-CLOSED:
 * çözülmemiş yönetici cevabı (`undefined`) ya da "soramadık" (`UNKNOWN`)
 * üye sayılmaz, tanınmayan bir `audience` değeri kimseyi kapsamaz.
 */
export function audienceAllows(audience, { upn, isAppAdmin } = {}) {
  if (audience === "*") return true
  // Güvenlik › Yetkiler'de "Yönetici" işaretli kişi; sorulamadıysa kapalı (fail-closed).
  if (audience === "admins" || audience === "appAdmins") return isAppAdmin === true
  if (Array.isArray(audience)) {
    if (listsAdmins(audience) && isAppAdmin === true) return true
    const me = norm(upn)
    return me !== "" && audience.some((a) => !isAdminWord(a) && norm(a) === me)
  }
  return false
}

const isAdminWord = (a) => a === "admins" || a === "appAdmins"
const listsAdmins = (list) => list.some(isAdminWord)

/**
 * Cevap HENÜZ verilemiyor mu. Yalnız `"admins"` kitlesinde ve üyelik sorusu
 * yoldayken doğru: bir rota o arada "hayır" deyip yönlendirseydi, yer imiyle
 * gelen bir yönetici cevap gelmeden sayfadan atılırdı. UPN listesi eşzamanlı
 * okunuyor, orada bekleme hiç olmuyor.
 */
export function audiencePending(audience, { upn, isAppAdmin } = {}) {
  if (isAppAdmin !== undefined) return false
  if (audience === "admins" || audience === "appAdmins") return true
  // Karma listede adı geçen kişi beklemez; geçmeyen yönetici cevabını bekler.
  return Array.isArray(audience) && listsAdmins(audience) && !audienceAllows(audience, { upn })
}
