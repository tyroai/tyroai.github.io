import {
  acquireDataverseToken,
  refreshDataverseToken,
} from "@/freight/lib/auth/acquireToken";
import { DataverseError } from "./client";
import { FREIGHT_DATAVERSE_URL } from "@/lib/msal";
import { dvFetch, dvViaApi } from "@/lib/dvTransport";

/**
 * ✍️ Freight Dataverse'e yazan TEK yüzey.
 *
 * Okuma istemcisi (`realClient.ts`) "GET only" sözü veriyor ve dört ayrı yerde
 * "mutation metodu EKLENMEMELİ" yazıyor. O sözü bozmak yerine yazma ayrı bir
 * dosyada duruyor: neyin yazılabildiğini denetlemek isteyen tek bir yere bakar.
 *
 * Bu modülün taşıdığı kurallar, hepsi bilinçli:
 *
 *  • **Beyaz liste.** İzin verilen tablo ve alan adları aşağıda sabittir.
 *    Listede olmayan bir ad geldiğinde SESSİZCE ATILMAZ, hata fırlatılır.
 *    Sessizce atmak, yanlışlıkla eklenmiş bir alanı görünmez kılar; hata
 *    onu ilk denemede yüzeye çıkarır.
 *  • **Yalnızca PATCH.** `POST`/`PUT`/`DELETE` bu dosyada TANIMLI DEĞİL, yani
 *    yanlışlıkla çağrılabilecek bir kayıt oluşturma/silme yolu yok. `PUT`
 *    özellikle dışarıda: kaydı değiştirir, `PATCH` yalnızca gövdedeki alanlara
 *    dokunur.
 *  • **Tek kayıt, kimliğiyle.** Adres her zaman `set(id)` biçiminde. Filtreye
 *    göre toplu güncelleme diye bir yol açılmadı.
 *  • **Yalnızca değişenler.** `undefined` değerler düşer; çağıran zaten
 *    değişmemiş alanı göndermez. Kullanıcı sadece tarihi değiştirdiyse
 *    gövdede sadece tarih olur.
 *
 * NOT — hedef tablo F&O'nun SANAL entity'si ve `mserp_tryai*` olanı ana
 * tablonun "AI türevi" bir projeksiyonu. Bu tür veri entity'leri F&O tarafında
 * salt okunur olabilir ve bunu Dataverse'e sormadan bilmenin yolu yok: 403/400
 * yanıtı buradan geçer ve `DataverseError` olarak yüzeye çıkar.
 */

const dataverseUrl = FREIGHT_DATAVERSE_URL.replace(/\/$/, "");

/** Gemi-ilişki satırındaki düzenlenebilir tarihler (VesselMilestones). */
export const SHIP_DATE_FIELDS = [
  "mserp_tryestimatedtimeofarrival", // LP-ETA
  "mserp_trynoraccepteddate", // LP-NOR
  "mserp_tryloadstartdate", // LP-SD
  "mserp_tryloadenddate", // LP-ED
  "mserp_trydeparturedatebl", // BL
  "mserp_arrivaldate", // DP-ETA
  "mserp_tryarrivalconfirmdate", // DP-NOR
  "mserp_trydischargestartdate", // DP-SD
  "mserp_trydischargeenddate", // DP-ED
] as const;

export const SHIP_RELATION_SET = "mserp_tryaiprojectshiprelationentities";

/**
 * Yazılabilir alanlar. Bu nesne dışında hiçbir alan yazılamaz — yeni bir alan
 * açmak bilinçli bir karar olsun diye tek yer burası.
 */
const WRITABLE: Record<string, ReadonlySet<string>> = {
  // TEK tablo. Proje adı (`mserp_etgtryprojecttableentities.mserp_projname`)
  // bilinçli olarak YOK: kapsam dışı kaldı ve kullanılmayan bir alanı
  // yazılabilir bırakmak, ileride yanlışlıkla yazılmasının tek şartını
  // sağlamak demek.
  [SHIP_RELATION_SET]: new Set<string>([
    "mserp_trypaymentstatus",
    // Sağ paneldeki "Operasyon Durumu". Serbest metin — ölçüldü
    // (2026-08-19): 17 farklı değer, İngilizce ve Türkçe karışık, aynı
    // durum iki dilde iki ayrı satır ("Waiting for loading." /
    // "Yükleme için bekleniyor."). Option set OLSAYDI buraya metin yazmak
    // kaydı bozardı; olmadığı için güvenli, ama form yine de kanonik bir
    // listeden seçtiriyor ki dağılma büyümesin.
    "mserp_tryshipmentstatus",
    // Sağ paneldeki "Önemli Not". Alan adı `mserp_trydescription` —
    // `mserp_description` DEĞİL. O ad PROJE ve ALT-PROJE tablolarına ait
    // (columnOrder.ts:74,103) ve gemi satırında yok; ilk yazdığımda onu
    // koymuştum ve alan formda boş geliyordu. Doğrulandı: PRJ000002710'da
    // `mserp_trydescription` dolu ve `$select` listesinde (columnOrder.ts:206).
    "mserp_trydescription",
    ...SHIP_DATE_FIELDS,
  ]),
};

/** Yalnızca 400/403 gövdelerindeki insan okur mesajı çıkarır. */
function extractError(body: unknown): string | undefined {
  if (!body || typeof body !== "object") return undefined;
  const o = body as Record<string, unknown>;
  if (o.error && typeof o.error === "object") {
    const e = o.error as Record<string, unknown>;
    if (typeof e.message === "string" && e.message) return e.message;
  }
  // Sanal entity'ler bazen OData zarfı yerine F&O servisinin gövdesini döner.
  if (typeof o.Message === "string") return o.Message;
  if (typeof o.ExceptionMessage === "string") return o.ExceptionMessage;
  if (typeof o.message === "string") return o.message;
  return undefined;
}

async function authedPatch(url: string, body: unknown, retryAfter401 = true): Promise<Response> {
  const token = dvViaApi() ? "" : await acquireDataverseToken();
  const res = await dvFetch(url, {
    method: "PATCH",
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      // Okuma istemcisinin ortak başlıklarında `Content-Type` YOK — orada
      // gövde de yok. Burada zorunlu: onsuz Dataverse gövdeyi reddeder.
      "Content-Type": "application/json; charset=utf-8",
      Accept: "application/json",
      "OData-MaxVersion": "4.0",
      "OData-Version": "4.0",
      // Güncellenen satırı geri istemiyoruz: gövde büyür ve sanal
      // entity'lerde temsil dönüşü her zaman desteklenmiyor.
      Prefer: "return=minimal",
    },
    body: JSON.stringify(body),
  });
  if (res.status === 401 && retryAfter401) {
    try {
      await refreshDataverseToken();
      return authedPatch(url, body, false);
    } catch {
      /* aşağıda hata olarak yüzeye çıkar */
    }
  }
  return res;
}

/**
 * Tek bir kaydın SEÇİLİ alanlarını günceller.
 *
 * @param entitySet `WRITABLE` içinde tanımlı bir tablo
 * @param id kaydın Dataverse GUID'i
 * @param patch yalnızca değişmiş alanlar; `undefined` değerler düşer
 * @returns gönderilen gövde (çağıran ne yazıldığını loglayabilsin diye)
 * @throws beyaz liste dışı tablo/alan geldiğinde, ya da Dataverse reddettiğinde
 */
export async function patchRecord(
  entitySet: string,
  id: string,
  patch: Record<string, unknown>
): Promise<Record<string, unknown>> {
  const allowed = WRITABLE[entitySet];
  if (!allowed) {
    throw new Error(`writeClient: "${entitySet}" yazılabilir tablolar arasında değil`);
  }
  if (!id) throw new Error("writeClient: kayıt kimliği boş");

  const body: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (v === undefined) continue;
    if (!allowed.has(k)) {
      // Atmak değil FIRLATMAK: sessizce düşen bir alan, "kaydettim ama
      // gitmemiş" diye geri döner ve sebebi hiç görünmez.
      throw new Error(`writeClient: "${k}" alanı ${entitySet} için yazılabilir değil`);
    }
    body[k] = v;
  }
  if (Object.keys(body).length === 0) return {};

  const url = `${dataverseUrl}/api/data/v9.2/${entitySet}(${id})`;
  const res = await authedPatch(url, body);

  if (!res.ok) {
    let detail: string | undefined;
    try {
      const text = await res.text();
      detail = text ? extractError(JSON.parse(text)) ?? text.slice(0, 300) : undefined;
    } catch {
      /* gövde okunamadı — durum kodu yine de anlamlı */
    }
    throw new DataverseError(
      detail ?? `Dataverse ${res.status} döndü`,
      res.status,
      undefined
    );
  }
  return body;
}
