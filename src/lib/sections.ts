// tyro'nun içinde ayrı uygulama gibi duran bölümler (tyroProject, tyroTicket): kendi yolu, kendi kenar menüsü.
// Menüde satırları yok; AI Çözümler'deki karttan açılırlar. Kabuk (ana paket) ile bölüm buradan okur.

export interface Section {
  key: "rm" | "tibot"
  path: string
  /** Logoya basınca açılan ilk sayfa. */
  home: string
  /** Logoda "tyro"nın yanındaki ek (`components/brand/tyroLogoPaths`). */
  suffix: string
}

export const SECTIONS: readonly Section[] = [
  { key: "tibot", path: "/tyro-ticket", home: "/tyro-ticket", suffix: "Ticket" },
]

export function sectionOf(pathname: string): Section | null {
  return SECTIONS.find((s) => pathname === s.path || pathname.startsWith(`${s.path}/`)) ?? null
}

const RETURN_KEY = "tyro-rm-return"

/** Bölüm dışındaki son adres: "tyro'ya geç" oraya döner. */
export function rememberReturn(address: string): void {
  try {
    window.sessionStorage.setItem(RETURN_KEY, address)
  } catch {
    // Depolama kapalıysa dönüş Anasayfa'ya.
  }
}

export function returnPath(): string {
  try {
    const p = window.sessionStorage.getItem(RETURN_KEY)
    return p && !sectionOf(p.split(/[?#]/)[0]) ? p : "/myspace"
  } catch {
    return "/myspace"
  }
}
