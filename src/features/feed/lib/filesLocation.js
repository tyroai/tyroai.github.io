import { CDN_FOLDERS, POLICY_ITEMS } from "@/features/feed/lib/corporateFiles"


export const SOURCES = ["all", "onedrive", "sharepoint", "corporate", "mail", "onenote"]

const ID = /^[A-Za-z0-9!_.-]{2,200}$/
const SITE = /^[a-z0-9.-]+,[0-9a-f-]{36},[0-9a-f-]{36}$/i

export function decodeLoc(token) {
  if (!token || typeof token !== "string" || token.length > 450) return null
  if (token === "od") return { kind: "onedrive", token }
  if (token === "sp") return { kind: "sites", token }
  if (token === "c") return { kind: "corporate", token }
  if (token === "c~img") return { kind: "cdnRoot", token }
  if (token === "c~pol") return { kind: "policyRoot", token }
  const [head, a, b, ...rest] = token.split("~")
  if (rest.length) return null
  if (head === "s" && SITE.test(a ?? "") && b === undefined)
    return { kind: "site", siteId: a, token }
  if (head === "d" && ID.test(a ?? "") && b === undefined)
    return { kind: "drive", driveId: a, token }
  if (head === "i" && ID.test(a ?? "") && ID.test(b ?? ""))
    return { kind: "folder", driveId: a, itemId: b, token }
  if (head === "c" && a === "img" && CDN_FOLDERS.some((f) => f.cdnFolderId === b))
    return { kind: "cdnFolder", cdnFolderId: b, token }
  if (head === "c" && a === "pol" && POLICY_ITEMS.some((p) => p.policyId === b))
    return { kind: "policy", policyId: b, token }
  return null
}

export function tokenFor(item) {
  if (!item) return null
  if (item.cdnFolderId) return `c~img~${item.cdnFolderId}`
  if (item.policyId) return `c~pol~${item.policyId}`
  if (item.kind === "site" && SITE.test(item.siteId ?? "")) return `s~${item.siteId}`
  if (item.kind === "drive" && ID.test(item.driveId ?? "")) return `d~${item.driveId}`
  if (item.kind === "folder" && ID.test(item.driveId ?? "") && ID.test(item.itemId ?? ""))
    return `i~${item.driveId}~${item.itemId}`
  return null
}

export function sourceOfLoc(loc) {
  if (!loc) return "all"
  if (loc.kind === "onedrive") return "onedrive"
  if (loc.kind === "sites" || loc.kind === "site") return "sharepoint"
  if (["corporate", "cdnRoot", "cdnFolder", "policyRoot", "policy"].includes(loc.kind))
    return "corporate"
  return null
}

export function listingFor(loc) {
  if (!loc) return null
  if (loc.kind === "onedrive") return { kind: "onedrive" }
  if (loc.kind === "sites") return { kind: "sites" }
  if (loc.kind === "site") return { kind: "site", siteId: loc.siteId }
  if (loc.kind === "drive") return { kind: "drive", driveId: loc.driveId }
  if (loc.kind === "folder") return { kind: "folder", driveId: loc.driveId, itemId: loc.itemId }
  return null
}
