/**
 * Dataverse hatasının KULLANICIYA ne dediğini ayırır.
 *
 * Neden gerekli: F&O'nun 403 cümlesi 400 karakterlik bir GUID yığınıdır
 * ("Principal user (Id=…, type=8, roleCount=2, …) is missing
 * prvReadcdm_company privilege (Id=…) on OTC=10400 for entity
 * 'cdm_company'…"). O metin YÖNETİCİ için tek teşhis kaynağıdır ve
 * SİLİNMEZ — ama onu tek başına basmak, kullanıcıya "sistem bozuk"
 * dedirtiyor. Oysa cevap tek cümledir: bu tabloyu okuma yetkiniz yok,
 * rolünüze eklenmesi gerekiyor.
 *
 * Ayrım metinden yapılır çünkü taşıma katmanı HTTP kodunu mesajın başına
 * yazıyor (`realClient.ts` → "403 Forbidden — <F&O cümlesi>") ve ayrı bir
 * hata sınıfı eklemek okuma istemcisinin sözleşmesini değiştirirdi.
 */
export type DataverseErrorKind = "permission" | "generic";

export function dataverseErrorKind(message: string | null): DataverseErrorKind {
  if (!message) return "generic";
  const m = message.toLowerCase();
  if (m.includes("is missing prv") || m.includes("missing privilege")) return "permission";
  // F&O'nun KENDİ reddi (sanal entity'nin arkasındaki güvenlik rolü):
  // "You do not have permission to execute <Entity> retrieveMultiple. A
  // Finance and Operations administrator must assign you…". Durum kodu 400
  // geliyor, yani aşağıdaki 403 kapısı onu hiç görmüyordu.
  if (m.includes("you do not have permission to execute") || m.includes("finance and operations administrator")) {
    return "permission";
  }
  // 401 DEĞİL: o oturum sorunudur ve sessiz yenileme zaten deniyor.
  if (m.includes("403") && (m.includes("privilege") || m.includes("principal user"))) {
    return "permission";
  }
  return "generic";
}

/**
 * F&O cümlesinden yetki adını çeker ("prvReadcdm_company") — yöneticiye
 * "şunu ekleyin" diyebilmek için. Bulunamazsa null.
 */
export function missingPrivilege(message: string | null): string | null {
  if (!message) return null;
  const m = /\b(prv[A-Za-z_]+)\b/.exec(message);
  return m ? m[1] : null;
}

/**
 * Yetki adından TABLO adını türetir: "prvReadmserp_tryaimonthlybudget…"
 * → "mserp_tryaimonthlybudget…".
 *
 * ⚠️ Mesaj bir dönem tabloyu SABİT yazıyordu ("Company / cdm_company").
 * O metin, 2026-08-26'daki tek bilinen vakadan kalmıştı (bütçe sorgusu bir
 * lookup yüzünden `cdm_company`ye dokunuyordu; alan sorgudan çıkarıldı).
 * Sahada BAŞKA bir yetki eksiği çıkınca (bütçe entity'sinin KENDİ okuma
 * yetkisi) ekran yöneticiye YANLIŞ tabloyu gösterdi — verilen yetki
 * sorunu çözmezdi. Tablo artık yetkinin kendisinden okunuyor.
 */
export function missingPrivilegeTable(message: string | null): string | null {
  const priv = missingPrivilege(message);
  if (!priv) return null;
  const m = /^prv(?:Read|Write|Create|Delete|Append|AppendTo|Assign|Share)(.+)$/.exec(priv);
  return m ? m[1] : null;
}
