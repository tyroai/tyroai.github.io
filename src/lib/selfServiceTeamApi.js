import { readTeamService } from "@/lib/leaveService"
import { SelfServiceError } from "@/lib/selfServiceError"
import { flowOutcomes } from "@/lib/selfServiceLeaveFlow"
import { teamPeople, withBalances, withLeaves } from "@/lib/selfServiceTeamQuery"
import { takeTeamLeave } from "@/lib/teamLeaveWarm"

/**
 * Ekibim — ekibin İZİN bilgisi görevliden (`readTeamService`, ADR 0014; yalnız bakiye ve izinler).
 * Ekibi görevli Graph'tan kullanıcı adına kendisi bulur, gizlilik sunucuda; burada yalnız eşleme ve
 * kesişim (`selfServiceTeamQuery.js`). Tarayıcı ERP'ye gitmez (docs/features/self-servis-ekibim.md).
 */

/** Görevli cevabı → `fetchTeamLeave` dönüşü; yalnız istenen anahtarlar. */
function fromService(srv, input) {
  const wanted = new Set(input.map((p) => p.key))
  const members = Object.fromEntries(
    Object.entries(srv.members ?? {})
      .filter(([key]) => wanted.has(key))
      .map(([key, m]) => [key, { ...m, balance: null, leaves: [] }]),
  )
  if (srv.status !== "ready" || !Object.values(members).some((m) => m.personnel))
    return { status: "empty", members, failed: [] }
  return {
    status: "ready",
    members: withLeaves(
      withBalances(members, srv.balanceRows),
      srv.leaveRows,
      flowOutcomes(srv.flows ?? []),
    ),
    failed: srv.failed ?? [],
    errors: srv.errors ?? {},
  }
}

/**
 * `people`: Graph üyeleri (`relation` ile) ya da `[{ key, addresses: [posta, UPN], employeeId?,
 * relation? }]`. Dönüş `{ status, members, failed }` — `status`: "ready" ya da "empty" (ERP'de
 * kimse eşleşmedi ya da rol göstermedi); `members[key]` = `{ alias, personnel, relation, balance,
 * leaves }`; `failed`: düşen bölümler ("balance" · "leaves"; `errors`: bölümün kodu). Yetki reddi
 * `SelfServiceError("denied")`. `owner` (hesap kimliği): bu hesap için önceden başlatılmış okuma
 * varsa o kullanılır (`teamLeaveWarm`).
 */
export async function fetchTeamLeave(people, { direct = false, owner } = {}) {
  const input = teamPeople(people)
  // Görevli: ekibi kendisi bulur; sonuç istenen kişilerle kesişir — ekip dışı biri eklenemez,
  // tek kişi isteyen (1:1) yalnız onu alır. Tarayıcı ERP'ye gitmez. `direct` (yöneticinin
  // başkasının ekibine bakan deneme görünümü) görevlide yok: kodlu hata.
  if (direct) throw new SelfServiceError("error", "görevli · view-as")
  const srv = await (takeTeamLeave(owner) ?? readTeamService())
  if (!srv) throw new SelfServiceError("error", "görevli · unavailable")
  return fromService(srv, input)
}
