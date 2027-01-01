/**
 * Self Servis'in taslak akışı — yeni ERP entity'leri (TRYAIWorker*). `/self-service` bu akışla F&O'ya
 * doğrudan açılır (görevli, OData, yazımlar kişi adına OBO): izin, avans ve masraf TASLAK açılır,
 * gönderilmemiş taslak düzenlenir ve silinir, onaya gönderme ayrı adım; masraf kategorileri ERP'den,
 * yansıtma şirketinin yerelleştirmesine göre. Yetkiyi ERP'nin kendi rolü denetler.
 * Belge: docs/features/self-servis-v2.md.
 *
 * Kapatmak: `enabled: false` — `/self-service` eski yola döner (geri dönüş).
 */
export const SELF_SERVICE_V2_PAGE = Object.freeze({
  enabled: true,
  audience: "*" as const,
})

/**
 * Self Servis (DV): aynı akış Dataverse sanal tablolarından (`/self-service-v2`, kullanıcı
 * menüsünde) — iki yolu kıyaslamak için, yalnız uygulama yöneticileri.
 */
export const SELF_SERVICE_DV_PAGE = Object.freeze({
  enabled: true,
  audience: "admins" as const,
})
