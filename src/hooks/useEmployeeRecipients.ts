import { useMemo } from "react"
import { useCompanyDirectory } from "@/hooks/useCompanyDirectory"
import { useMe } from "@/hooks/useMe"
import { useRecentPeople } from "@/hooks/useRecentPeople"
import { domainOf, employeeKeys, isEmployee, type Recipient } from "@/lib/employeeRecipients"
import { searchPeople } from "@/lib/peopleIndex"

type DirPerson = { name: string; address: string; upn?: string }
type Hit = { person: DirPerson }

export type EmployeeLookup = {
  /** Rehberde arama; rehber hazır değilse `null` (alan People API'ye düşer, `accept` ile). */
  search: (text: string) => Recipient[] | null
  accept: (p: Recipient) => boolean
}

const LIMIT = 8

/**
 * İmzalı form postası (izin, masraf) için alıcı kaynağı: yazıştığın kişilerden yalnız çalışanlar
 * (`suggestions`) ve rehberde arama (`lookup`, `RecipientField › employees`).
 */
export function useEmployeeRecipients(enabled = true): {
  suggestions: Recipient[]
  lookup: EmployeeLookup
} {
  const recent = useRecentPeople(enabled) as Recipient[]
  const dir = useCompanyDirectory(enabled) as {
    people: DirPerson[] | null
    index: unknown[]
  }
  const me = useMe() as { email?: string } | null
  const myDomain = domainOf(me?.email)

  const keys = useMemo(() => employeeKeys(dir.people), [dir.people])
  const lookup = useMemo<EmployeeLookup>(() => {
    const domains = new Set(myDomain ? [myDomain] : [])
    const index = dir.index
    return {
      search: (text) =>
        index.length
          ? (searchPeople(index, text) as Hit[]).slice(0, LIMIT).map(({ person: p }) => ({
              name: p.name,
              address: p.address,
              upn: p.upn,
            }))
          : null,
      accept: (p) => isEmployee(p, keys, domains),
    }
  }, [dir.index, keys, myDomain])
  const suggestions = useMemo(() => recent.filter(lookup.accept), [recent, lookup])
  return { suggestions, lookup }
}
