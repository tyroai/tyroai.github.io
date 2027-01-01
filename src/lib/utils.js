import { clsx } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"
import { DESIGN_TOKEN_NAMES } from "@/lib/designTokenNames"

const twMerge = extendTailwindMerge({ extend: { theme: DESIGN_TOKEN_NAMES } })

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

const ALLOWED_PROTOCOLS = ["http:", "https:", "mailto:"]

export function safeExternalUrl(raw) {
  const s = String(raw ?? "").trim()
  if (!s || s === "#") return "#"
  try {
    const u = new URL(s)
    if (ALLOWED_PROTOCOLS.includes(u.protocol)) return u.toString()
  } catch {
  }
  return "#"
}

export function isAllowedUrl(raw) {
  const s = String(raw ?? "").trim()
  if (!s || s === "#") return true
  try {
    const u = new URL(s)
    return ALLOWED_PROTOCOLS.includes(u.protocol)
  } catch {
    return false
  }
}

export function foldTr(s) {
  return String(s ?? "")
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
}

const trCollator = new Intl.Collator("tr", { sensitivity: "base" })
export const trSort = trCollator.compare
