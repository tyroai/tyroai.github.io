import { useMemo, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { Label } from "@/components/ui/label"
import { foldSearch } from "@/lib/foldSearch"
import { usePeopleSearch } from "@/hooks/useRecentPeople"

/**
 * Alıcı çipleri + serbest giriş — posta gönderen HER kutunun tek tarifi.
 *
 * ⚠️ **İKİ YERDE KOPYA DEĞİL, TEK TANIM.** Bir dönem yalnız
 * `FileMailDialog`in içinde yaşıyordu; uyarı postası ikinci bir kutu
 * açınca blok birebir kopyalanacaktı. `OverviewScrollHint` kararının
 * aynısı: aynı jesti çizen iki kopya zamanla iki farklı davranışa döner
 * (biri Backspace'i yutar, öteki yutmaz).
 *
 * ⚠️ **ADRESİ OLMAYAN GİRDİ KABUL EDİLİR AMA İŞARETLİ KALIR.** Kullanıcı
 * ad da yazabiliyor; gönderim yolunda `unresolvedRecipients` onları ayırıp
 * çağırana bildiriyor — Exchange'in çözemeyeceği bir adı yollamak, sessizce
 * yanlış kişiye ulaşmak demek.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function RecipientField({ id, label, value, onChange, suggestions, placeholder, directory = true, action, avatars = false }) {
  const [text, setText] = useState("")
  const inputRef = useRef(null)
  // Şirket dizini — yerel listede olmayan kişiler için (People API). İzin
  // yoksa sessizce boş döner ve yerel liste tek başına çalışır; ayrıntı
  // `useRecentPeople.js`te.
  const remote = usePeopleSearch(text, directory)

  // ⚠️ **KATLAMA `foldSearch`, DÜZ `toLowerCase()` DEĞİL** (2026-09-18,
  // sahada bildirildi: *"pınar diye aratınca kimse çıkmıyor"*). Ölçüldü:
  // `"Ayşe".toLowerCase()` → `"pınar"`, ama `"PINAR".toLowerCase()` →
  // `"pinar"` (noktasız I varsayılan yerelde noktalı i'ye iner). Yani düz
  // katlamayla "pinar" da "PINAR" da yazan kişi "Ayşe"ı BULAMIYORDU —
  // yalnız noktasız ı ile yazan bulabiliyordu. Dizinin kendi kuralı
  // (`securityModel.js`) zaten buydu, bu alan geride kalmıştı.
  const matches = useMemo(() => {
    const q = foldSearch(text)
    if (q.length < 2) return []
    const taken = new Set(value.map((v) => (v.address || "").toLowerCase()))
    const local = suggestions.filter(
      (p) =>
        !taken.has(p.address.toLowerCase()) &&
        (foldSearch(p.name).includes(q) || foldSearch(p.address).includes(q)),
    )
    // Yerel eşleşmeler ÖNCE (yazıştığın kişi, dizindeki adaşından önce
    // gelmeli), dizin sonuçları arkadan; adres küçük harfle tekilleşir.
    const seen = new Set(local.map((p) => p.address.toLowerCase()))
    const extra = remote.filter((p) => {
      const k = p.address.toLowerCase()
      if (taken.has(k) || seen.has(k)) return false
      seen.add(k)
      return true
    })
    return [...local, ...extra].slice(0, 6)
  }, [text, suggestions, remote, value])

  const add = (entry) => {
    const trimmed = typeof entry === "string" ? entry.trim().replace(/[;,]$/, "") : null
    const next = trimmed ? { name: trimmed, address: EMAIL_RE.test(trimmed) ? trimmed : "" } : entry
    if (!next || (!next.address && !next.name)) return
    if (value.some((v) => (v.address || v.name) === (next.address || next.name))) return
    onChange([...value, next])
    setText("")
  }

  return (
    <div className="space-y-1.5" data-slot="recipient-root">
      <div className="flex items-baseline justify-between gap-2" data-slot="recipient-head">
        <Label htmlFor={id} className="text-[0.71875rem] text-muted-foreground">
          {label}
        </Label>
        {action}
      </div>
      <div
        data-slot="recipient-box"
        className="flex min-h-9 flex-wrap items-center gap-1 rounded-lg border border-input bg-transparent px-2 py-1.5 focus-within:ring-2 focus-within:ring-brand/30"
        onClick={() => inputRef.current?.focus()}
      >
        {value.map((p) => (
          <span
            key={p.address || p.name}
            data-slot="recipient-chip"
            className="inline-flex items-center gap-1 rounded-md bg-brand/10 px-1.5 py-0.5 text-[0.71875rem] text-brand-ink"
          >
            {avatars && (
              <span aria-hidden="true" data-slot="recipient-avatar" className="grid size-4 shrink-0 place-items-center rounded-full bg-brand/15 text-[0.5rem] font-bold">
                {p.name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w.charAt(0).toLocaleUpperCase("tr")).join("")}
              </span>
            )}
            {p.name}
            <button
              type="button"
              aria-label={p.name}
              onClick={(e) => {
                e.stopPropagation()
                onChange(value.filter((v) => v !== p))
              }}
              className="grid size-3.5 place-items-center rounded-sm opacity-60 hover:opacity-100"
            >
              <HugeiconsIcon icon={Cancel01Icon} className="size-3" strokeWidth={2.4} />
            </button>
          </span>
        ))}
        <input
          id={id}
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // Enter / virgül / noktalı virgül çipe çevirir; boşken geri silme
            // son çipi alır — her posta istemcisinin davranışı.
            if (e.key === "Enter" || e.key === "," || e.key === ";") {
              e.preventDefault()
              add(matches[0] ?? text)
            } else if (e.key === "Backspace" && !text && value.length) {
              onChange(value.slice(0, -1))
            }
          }}
          onBlur={() => text.trim() && add(text)}
          placeholder={value.length ? "" : placeholder}
          className="min-w-[8rem] flex-1 bg-transparent text-[0.78125rem] outline-none placeholder:text-muted-foreground/70"
        />
      </div>
      {matches.length > 0 && (
        <ul className="rounded-lg border border-border/60 bg-popover p-1 shadow-sm">
          {matches.map((p) => (
            <li key={p.address}>
              <button
                type="button"
                // `onMouseDown` + preventDefault ŞART: tıklama tamamlanmadan
                // input blur oluyor, blur da yazılan ham metni ("pınar")
                // çipe çeviriyordu — seçilen kişinin ADRESİ böyle kaybolup
                // yerine çözümlenemez bir ad kalıyordu (sahada görüldü).
                // Odak korununca blur hiç çalışmıyor ve seçim ayakta kalıyor.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => add(p)}
                className="flex w-full flex-col items-start rounded-md px-2 py-1 text-left hover:bg-accent/60"
              >
                <span className="text-[0.75rem] font-medium leading-tight">{p.name}</span>
                <span className="text-[0.65625rem] leading-tight text-muted-foreground">{p.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
