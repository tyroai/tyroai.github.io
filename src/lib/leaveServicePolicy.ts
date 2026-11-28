import { audienceAllows } from "@/lib/audience"

/**
 * SELF SERVİS GÖREVLİSİ — kimin izin kayıtları ERP'ye doğrudan değil, sitenin kendi ara servisi
 * (`/api/selfservice/*`) üzerinden okunur ve açılır. Tek kumanda noktası; karar
 * `docs/decisions/0014-self-servis-gorevlisi.md`.
 *
 * - `audience`: uygulama yöneticileri (Güvenlik › Yetkiler'de "Yönetici" işaretli). Kapı tarayıcıda;
 *   görevli girişli herkese açık, çünkü yalnız kişinin KENDİ kaydını döndürür — yönetici olmayan
 *   biri ucu elle çağırsa da başkasının kaydını göremez. Görevlinin ERP hesabı kurulmamışsa ya da
 *   yönetici bilgisi okunamazsa tarayıcı bugünkü yoluna döner (fail-closed), kimse takılmaz.
 * - Kapsam: izin geçmişi ve bakiyesi (Self Servis + Anasayfa kartı), izin, avans ve masraf talebi
 *   (OBO, kişi adına), masraf satırları ve başlıkları, iş avansları, masraf girebileceğim kişiler,
 *   iş bilgisi, şirket bilgisi, Ekibim, kutlama tarihleri, Tebrikler ve temsilci ataması (avans ve
 *   temsilci F&O OData'ya).
 * - Kitle: herkes (`"*"`, ürün sahibinin kararı). Daraltmak: `"appAdmins"` ya da UPN listesi.
 *
 * Görevli tek yol: tarayıcı ERP'ye doğrudan gitmez (tablo adları ve ortam adresi pakette yok).
 * Görevli bozulursa geri dönüş sürümle: `npm run rollback` (ADR 0014 › Geri dönüş).
 */
export const LEAVE_SERVICE = Object.freeze({
  enabled: true,
  audience: "*" as string | readonly string[],
})

type Policy = { enabled: boolean; audience: string | readonly string[] }

/** `isAppAdmin`: kişinin yönetici bayrağı (`undefined` = bilinmiyor → kapalı). */
export function leaveServiceFor(
  upn: string | null | undefined,
  isAppAdmin: boolean | undefined = undefined,
  policy: Policy = LEAVE_SERVICE,
) {
  return policy.enabled === true && audienceAllows(policy.audience, { upn, isAppAdmin })
}
