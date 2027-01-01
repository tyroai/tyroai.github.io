import { recIdOf } from "@/lib/selfServiceLeaveFlow"
import { toBalance, toLeave } from "@/lib/selfServiceModel"
import { leaveIssue } from "@/lib/selfServiceSanity"
import { visibleLeaves } from "@/lib/selfServiceTeamPrivacy"
import { isReport, relationOf } from "@/lib/teamCircle"

/**
 * Ekibim — görevlinin cevabının SAF eşlemesi (istek yok; görevli `selfServiceTeamApi.js`). Kimlik
 * Graph'tan gelir (`lib/teamCircle.js`: yönetici, ekip arkadaşları, bana bağlılar); ERP'den YALNIZ
 * izin bakiyesi ve izinler, görevli okur. Bana bağlı olmayanın bakiyesi sorulmaz, izni eşlenirken
 * türsüzleşir (`lib/selfServiceTeamPrivacy.js`).
 */

const text = (s) => String(s ?? "").trim()
const lower = (s) => text(s).toLowerCase()

/** Ekip üyesinin anahtarı: ERP çemberinin verdiği (`key`), yoksa Graph kimliği, yoksa adresi. */
export const memberKey = (person) => text(person?.key) || text(person?.id) || lower(person?.address)

/**
 * Graph üyeleri (`memberFromGraph` + `relation`) ya da `{ key, addresses, relation }` → ERP
 * girdisi `[{ key, addresses, employeeId, relation }]` (adresler küçük harf ve tekil; adressiz
 * üye çıkar; ilişkisi bilinmeyen en kısıtlısı, "peer").
 */
export function teamPeople(people) {
  return (people ?? [])
    .map((p) => ({
      key: memberKey(p),
      addresses: [...new Set([...(p.addresses ?? []), p.address, p.upn].map(lower))].filter(
        Boolean,
      ),
      employeeId: text(p.employeeId),
      relation: relationOf(p),
    }))
    .filter((p) => p.key && p.addresses.length)
}

const matched = (members) => Object.values(members ?? {}).filter((m) => m.personnel)

const copy = (members) =>
  Object.fromEntries(Object.entries(members ?? {}).map(([k, m]) => [k, { ...m }]))

/** Bakiye satırlarını bana bağlı üyelere ekler (yeni nesne; üye başına ilk satır). */
export function withBalances(members, rows) {
  const out = copy(members)
  const byAlias = new Map(
    matched(out)
      .filter(isReport)
      .map((m) => [m.alias, m]),
  )
  for (const r of rows ?? []) {
    const m = byAlias.get(lower(r.alias))
    if (m && !m.balance) m.balance = toBalance(r)
  }
  return out
}

/** İzin satırının ERP kayıt numarası — iş akışı sonucunun anahtarı (`selfServiceLeaveFlow.js`). */
export const leaveRecId = (r) => recIdOf(r?.id)

/**
 * İzin satırlarını üyelere ekler (yeni nesne; `toLeave`, başlangıca göre). `flows`: durum alanı
 * "None" kalan izinlerin iş akışı sonucu (`Map(kayıt no → sonuç)`) — kendi izinlerindeki gibi;
 * yoksa biten izin "onayda" görünüyordu. GİZLİLİK: bana bağlı olmayanın kaydı burada türsüzleşir
 * (`visibleLeaves`) — önbelleğe ve ekrana tür, saat gitmez.
 */
export function withLeaves(members, rows, flows = null) {
  const out = copy(members)
  const byPersonnel = new Map(matched(out).map((m) => [m.personnel, m]))
  const raw = new Map([...byPersonnel].map(([p, m]) => [p, [...(m.leaves ?? [])]]))
  for (const r of rows ?? []) {
    const leave = toLeave(r, flows?.get(leaveRecId(r)) ?? null)
    // Tutarsız kayıt (ör. tek güne 50 gün) ekibin görünümüne de girmez.
    if (!leaveIssue(leave)) raw.get(text(r.personnel))?.push(leave)
  }
  for (const [personnel, list] of raw) {
    const m = byPersonnel.get(personnel)
    m.leaves = visibleLeaves(m, list).sort((a, b) => (a.start ?? 0) - (b.start ?? 0))
  }
  return out
}
