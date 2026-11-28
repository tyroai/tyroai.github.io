import { ymd } from "@/lib/leaveDays"
/**
 * Temsilci atamanın planı ve yazımı. Plan formun değerlerinden kurulur: izne çıkan kişi (oturumun
 * adresi), temsilci, başlangıç ve bitiş. Kayıt İK MCP'sinin `create_delegation`ıyla BİREBİR
 * (`tyro-hr-mcp` › `tools/hr.py`): kullanıcılar adresin @'ten önceki kısmı, başlangıç
 * `T00:00:00Z`, bitiş `T23:59:59Z` (aynı gün bile başlangıç < bitiş), kapsam tüm onaylar, kayıt
 * aktif. MCP F&O'nun OData ucuna (`TRYWorkflowWorkItemDelegationParameters`) yazıyor; tarayıcı
 * aynı tablonun Dataverse projeksiyonuna. Biri
 * değişirse öteki de değişir.
 *
 * ⚠️ Saatler UTC: İstanbul'da devir 03:00'te başlar, bitişten sonraki gün 02:59'a kadar sürer.
 * MCP'yle aynı kalsın diye bilerek böyle; düzeltilecekse ikisi birlikte.
 */

const DEMO_MS = 1400

// Dataverse seçenek değerleri (EntityDefinitions'tan okundu).
export const TYPE_ALL = 200000000
export const ENABLED_YES = 200000001

/** Adresin ERP kullanıcısı: @'ten önceki kısım, küçük harf. */
export const aliasOf = (address) =>
  String(address || "")
    .split("@")[0]
    .trim()
    .toLowerCase()

/**
 * Formdan plan. Hatalar alan anahtarlarıyla (`person` · `start` · `end`) döner; `self`: kişi
 * kendini seçmiş.
 */
export function delegatePlan({ person, start, end, email }) {
  const errors = {}
  if (!person?.address) errors.person = "needPerson"
  else if (email && aliasOf(person.address) === aliasOf(email)) errors.person = "self"
  if (!start) errors.start = "needDate"
  if (!end) errors.end = "needDate"
  if (start && end && end < start) errors.end = "endBefore"
  if (Object.keys(errors).length) return { ok: false, errors }
  return {
    ok: true,
    person: { name: person.name || person.address, address: person.address },
    start,
    end,
    record: {
      user: aliasOf(email),
      delegateTo: aliasOf(person.address),
      from: `${ymd(start)}T00:00:00Z`,
      to: `${ymd(end)}T23:59:59Z`,
      scope: TYPE_ALL,
      enabled: ENABLED_YES,
    },
  }
}

// Yazıcı tembel: görevli istemcisi MSAL'a bağlı, plan ise saf kalsın (testler ve ilk yükleme).
// Görevliye yalnız temsilcinin adresi ve tarihler gider (`delegateService.ts`).
const writeRecord = async (_kind, _body, plan) =>
  (await import("@/lib/delegateService")).createDelegate({
    delegate: plan.person.address,
    start: ymd(plan.start),
    end: ymd(plan.end),
  })

export const DELEGATE_SET = "delegate"

/**
 * Yazım. `demo`: istek yok, bekleyip başarı döner (`result.demo` pencerede yazılır). `create`:
 * testte sahte yazıcı.
 *
 * ⚠️ Kaydın kimliği (`id`) GÖNDERİLMEZ — MCP de göndermiyor, kimliği F&O veriyor. F&O'da alan
 * GUID, Dataverse'te metin; sanal tablo köprüsü (`CDSVirtualEntityController`
 * › `convertEntityValueToFieldValue`) metni GUID'e çevirmiyor ve kayıt "Specified cast is not
 * valid" ile düşüyor (canlıda ölçüldü).
 */
export async function submitDelegate(plan, { onStep, demo = true, create = writeRecord } = {}) {
  onStep?.("delegate")
  if (demo) {
    await new Promise((r) => setTimeout(r, DEMO_MS))
    return { kind: "delegate", number: null, demo: true, record: plan.record }
  }
  await create(DELEGATE_SET, plan.record, plan)
  return { kind: "delegate", number: null, record: plan.record }
}
