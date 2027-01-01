
export interface Section {
  key: "rm" | "tibot"
  path: string
  home: string
  suffix: string
}

export const SECTIONS: readonly Section[] = [
  { key: "tibot", path: "/tyro-ticket", home: "/tyro-ticket", suffix: "Ticket" },
]

export function sectionOf(pathname: string): Section | null {
  return SECTIONS.find((s) => pathname === s.path || pathname.startsWith(`${s.path}/`)) ?? null
}

const RETURN_KEY = "tyro-rm-return"

export function rememberReturn(address: string): void {
  try {
    window.sessionStorage.setItem(RETURN_KEY, address)
  } catch {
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
