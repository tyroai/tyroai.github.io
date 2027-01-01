import { SelfServicePage } from "@/features/selfservice/SelfServicePage"
import { SelfServiceV2Provider } from "./SelfServiceV2Context"

/**
 * Self Servis'in taslak akışı (`/self-service`, herkes): Self Servis sayfası, v2 bağlamıyla — talep formları
 * yeni ERP entity'lerine taslak yazar, masraf kategorileri ERP'den gelir; gönderilmemiş taslaklar
 * kendi sekmesinin listesinde, tarihinin ayında "Taslak" satırı olarak durur (düzenle · sil ·
 * onaya gönder satırın altında). Kitle `lib/selfServiceV2Policy.ts`.
 *
 * Yazım F&O'ya doğrudan. `via="dv"` (`/self-service-v2`, başlık "Self Servis (DV)", kullanıcı
 * menüsünden): aynı akış, ERP'nin aynı entity'lerine Dataverse sanal tablolarından — kıyas için.
 */
export function SelfServiceV2Page({ via = "" }) {
  return (
    // `key`: iki adres aynı bileşen; React onu yeniden kullanınca taslaklar öbür yoldan kalıyordu.
    <SelfServiceV2Provider key={via} via={via}>
      <SelfServicePage {...(via ? { title: "selfService.v2.title" } : {})} />
    </SelfServiceV2Provider>
  )
}
