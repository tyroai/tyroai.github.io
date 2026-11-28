// Yazı girilen öğeler: düğme, onay kutusu ve dosya seçici klavye açmaz.
export const ENTRY =
  "input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=file]):not([type=range]):not([type=hidden]), textarea, [contenteditable=true]"

/** Öğe ekran klavyesi açan bir yazı alanı mı. */
export const isEntry = (el: Element | null | undefined): el is HTMLElement =>
  Boolean(el?.matches?.(ENTRY))

/**
 * Alan katlanmış bir bölümün içinde mi: arada taşmayı kesen ve boyu (ya da eni) sıfır olan bir ata
 * varsa alan çizili ama görünmez (ör. kapalı "Masraf bilgileri").
 */
function folded(el: Element, root: Element): boolean {
  for (let a = el.parentElement; a && a !== root; a = a.parentElement) {
    const cs = getComputedStyle(a)
    if (cs.overflowX === "visible" && cs.overflowY === "visible") continue
    const r = a.getBoundingClientRect()
    if (r.height < 1 || r.width < 1) return true
  }
  return false
}

/** Kökteki görünür, yazılabilir alanlar — belge (ekran) sırasıyla. */
export function entryFields(root: Element | null | undefined): HTMLElement[] {
  if (!root) return []
  return [...root.querySelectorAll<HTMLElement>(ENTRY)].filter((el) => {
    const field = el as HTMLInputElement
    return (
      !field.disabled &&
      !field.readOnly &&
      el.getClientRects().length > 0 &&
      getComputedStyle(el).visibility !== "hidden" &&
      !el.closest("[inert], [aria-hidden=true]") &&
      !folded(el, root)
    )
  })
}

// Dokununca kendi işini yapan öğeler: boş yere dokunuş sayılmaz.
const ACTIVE =
  "input, textarea, select, button, a[href], label, summary, [contenteditable=true], [role=button], [role=combobox], [role=option], [role=switch], [role=checkbox], [role=radio], [role=tab], [role=slider], [tabindex]:not([tabindex='-1'])"

/** Dokunulan yer `root` içinde etkileşimli bir öğe mi (kökün kendisi sayılmaz). */
export function hitsControl(target: EventTarget | null, root: Element): boolean {
  const hit = target instanceof Element ? target.closest(ACTIVE) : null
  return Boolean(hit && hit !== root && root.contains(hit))
}
