import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured } from "@/lib/msal"
import { cachedPerson, fetchPerson, personKey } from "@/lib/personDirectory"

const profileOf = (address) => cachedPerson(personKey({ address }))?.profile ?? null

/**
 * Atamalardaki kişilerin adı ve fotoğrafı — kişi kartının önbelleğinden (`personDirectory`):
 * satıra basınca açılan kart beklemeden dolu gelir. Sekme açılınca bir kez, kişi başına bir tur;
 * bulunamayan kişi ERP kimliğinden üretilen adla kalır. Dönüş: adres → `{ name, photo }`.
 */
export function useDelegatePeople(addresses) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const key = [...new Set(addresses)].sort().join("|")
  const [, bump] = useState(0)

  useEffect(() => {
    if (!isMsalConfigured || !account || !key) return
    let alive = true
    for (const address of key.split("|")) {
      if (profileOf(address)) continue
      fetchPerson(instance, account, { address }).then(() => alive && bump((n) => n + 1))
    }
    return () => {
      alive = false
    }
    // Hesap nesnesi her çizimde yeni; kimliği yeter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, account?.homeAccountId, instance])

  const out = new Map()
  for (const address of key ? key.split("|") : []) {
    const p = profileOf(address)
    if (p) out.set(address, { name: p.name || null, photo: p.photo ?? null })
  }
  return out
}

/** ERP kimliğinden okunur ad: "pinar.Demir" → "Ayşe Demir" (Graph adı gelene dek). */
export function nameFromId(id, locale = "tr") {
  return String(id ?? "")
    .split(/[._-]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toLocaleUpperCase(locale) + w.slice(1))
    .join(" ")
}
