import { requestOpenChat, setPendingAsk } from "@/lib/chatBus"


export function askTyroAboutFile(item, mode, t) {
  setPendingAsk({
    question: t(mode === "summarise" ? "files.summarisePrompt" : "files.workPrompt", {
      name: item.name,
      url: item.webUrl,
    }),
    agent: "tyroOffice",
  })
  requestOpenChat({ focusComposer: true })
}

const ONEDRIVE_TYPES = new Set(["personal", "business"])

export function isOwnDrive(item, myDriveId) {
  if (myDriveId && item.driveId) return item.driveId === myDriveId
  const url = item.webUrl || ""
  if (/\/personal\//i.test(url) || /-my\.[^/]*sharepoint\.com/i.test(url)) return true
  if (/\/sites\//i.test(url) || /\/teams\//i.test(url)) return false
  if (item.driveType) return ONEDRIVE_TYPES.has(item.driveType)
  return true
}

export function previewOnPlainClick(e, item, onOpen, external) {
  if (external) return
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  e.preventDefault()
  onOpen(item)
}

export function sourceUrl(item) {
  const raw = item?.webUrl || ""
  if (!raw) return ""
  try {
    const u = new URL(raw)
    if (!/\.sharepoint\.com$/i.test(u.hostname)) return raw
    if (/\/_layouts\//i.test(u.pathname) || /\.aspx$/i.test(u.pathname)) return raw
    if (item.kind && item.kind !== "file") return raw
    if (u.searchParams.has("web")) return raw
    u.searchParams.set("web", "1")
    return u.toString()
  } catch {
    return raw
  }
}

export function downloadFallbackUrl(item) {
  const raw = item?.webUrl || ""
  if (!raw || (item.kind && item.kind !== "file")) return ""
  try {
    const u = new URL(raw)
    if (!/\.sharepoint\.com$/i.test(u.hostname)) return ""
    if (/\/_layouts\//i.test(u.pathname) || /\.aspx$/i.test(u.pathname)) return ""
    u.searchParams.delete("web")
    u.searchParams.set("download", "1")
    return u.toString()
  } catch {
    return ""
  }
}

const WORD = new Set(["doc", "docx", "docm", "dot", "dotx", "rtf", "odt"])
const EXCEL = new Set(["xls", "xlsx", "xlsm", "xlsb", "ods"])
const POWERPOINT = new Set(["ppt", "pptx", "pptm", "pps", "ppsx", "odp"])

export function sourceKind(item) {
  const ext = (item?.ext || "").toLowerCase()
  if (WORD.has(ext)) return "word"
  if (EXCEL.has(ext)) return "excel"
  if (POWERPOINT.has(ext)) return "powerpoint"
  const url = item?.webUrl || ""
  if (/-my\.sharepoint\.com/i.test(url) || /\/personal\//i.test(url)) return "onedrive"
  if (/\.sharepoint\.com/i.test(url)) return "sharepoint"
  return "browser"
}
