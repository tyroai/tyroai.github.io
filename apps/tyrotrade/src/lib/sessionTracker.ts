import { tradeIdToken } from "@/lib/tradeApi"
import { ownEntry } from "@/lib/pageBuild"
import { msalInstance } from "@/lib/msal"
import {
  advance,
  expired,
  joinTab,
  leaveTab,
  newSession,
  payloadOf,
  restore,
  show,
  signatureOf,
  touch,
  type EndReason,
  type LoginKind,
  type Presence,
  type SessionState,
} from "@/lib/sessionClock"


const APP = "tyro Trade"
const STORE = "tyrotrade-app-session-v2"
const OLD_STORE = "tyrotrade-app-session"
export const FRESH_LOGIN = "tyrotrade-fresh-login"
const HIDDEN_SEND_GAP_MS = 5 * 60_000
const ACTIVITY_GAP_MS = 1000

const tab = crypto.randomUUID()
let myPage = "/"
let presence: Presence = { visible: true, focused: true }
let token: string | null = null
let lastSig = ""
let lastMove = 0
let started = false
let memory: SessionState | null = null
let storageBroken = false

function area(kind: "local" | "session"): Storage | null {
  try {
    return kind === "local" ? localStorage : sessionStorage
  } catch {
    return null
  }
}
const read = (kind: "local" | "session", k: string) => {
  try {
    return area(kind)?.getItem(k) ?? null
  } catch {
    return null
  }
}
const write = (kind: "local" | "session", k: string, v: string | null): boolean => {
  try {
    const store = area(kind)
    if (!store) return false
    if (v === null) store.removeItem(k)
    else store.setItem(k, v)
    return true
  } catch {
    return false
  }
}

const owner = () =>
  (msalInstance.getActiveAccount() ?? msalInstance.getAllAccounts()[0])?.localAccountId ?? ""

function load(): SessionState | null {
  const s = storageBroken ? memory : restore(read("local", STORE))
  return s && s.owner === owner() ? s : null
}
function save(s: SessionState | null) {
  memory = s
  if (!storageBroken && !write("local", STORE, s ? JSON.stringify(s) : null)) storageBroken = true
}

function safe<A extends unknown[]>(fn: (...args: A) => void) {
  return (...args: A) => {
    try {
      fn(...args)
    } catch {
    }
  }
}

function presenceNow(): Presence {
  return {
    visible: document.visibilityState === "visible",
    focused: document.hasFocus(),
  }
}

function freshLogin(): boolean {
  const fresh = read("session", FRESH_LOGIN) === "1"
  write("session", FRESH_LOGIN, null)
  return fresh
}

const BROWSERS: [RegExp, string][] = [
  [/Edg\/(\d+)/, "Edge"],
  [/OPR\/(\d+)/, "Opera"],
  [/SamsungBrowser\/(\d+)/, "Samsung"],
  [/Firefox\/(\d+)/, "Firefox"],
  [/CriOS\/(\d+)/, "Chrome"],
  [/Chrome\/(\d+)/, "Chrome"],
  [/Version\/(\d+).*Safari/, "Safari"],
]

export function browserOf(ua: string): string {
  let name = "Tarayıcı"
  for (const [re, label] of BROWSERS) {
    const m = re.exec(ua)
    if (m) {
      name = `${label} ${m[1]}`
      break
    }
  }
  const os = /iPhone|iPad|iPod/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : "Diğer"
  return `${name} · ${os}`
}

function meta() {
  const ua = navigator.userAgent
  const coarse = globalThis.matchMedia?.("(pointer: coarse)").matches ?? false
  return {
    build: /index-([\w-]+)\.js/.exec(ownEntry() ?? "")?.[1]?.slice(0, 8) ?? "",
    browser: browserOf(ua),
    device: /iPad|Tablet/.test(ua) ? "tablet" : coarse ? "mobile" : "desktop",
    pwa: globalThis.matchMedia?.("(display-mode: standalone)").matches ?? false,
    lang: (document.documentElement.lang || "").slice(0, 2),
  }
}

async function refreshToken() {
  token = (await tradeIdToken()) ?? token
}

function send(s: SessionState, end?: EndReason, force = false): SessionState {
  const body = { ...payloadOf(s, APP, end), ...meta() }
  const sig = signatureOf(body)
  if (!force && sig === lastSig) return s
  lastSig = sig
  const go = (id: string | null) => {
    if (!id) return
    fetch("/api/trade/session", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Tyro-Id": id },
      body: JSON.stringify(body),
      cache: "no-store",
      keepalive: true,
    }).catch(() => {})
  }
  if (token) go(token)
  else void refreshToken().then(() => go(token))
  return { ...s, pings: s.pings + 1, sentAt: Date.now() }
}

function begin(now: number, login: LoginKind, old: SessionState | null): SessionState {
  if (old) send(advance(old, now, presence))
  lastSig = ""
  const s = newSession(crypto.randomUUID(), now, myPage, login, owner(), tab)
  return send(s, undefined, true)
}

function onActivity() {
  if (!started) return
  const now = Date.now()
  if (now - lastMove < ACTIVITY_GAP_MS) return
  lastMove = now
  const s = load()
  if (!s || expired(s, now)) {
    save(begin(now, "cached", s))
    return
  }
  const next = touch(s, now, presence)
  save(joinTab(next.page === myPage ? next : { ...next, page: myPage }, tab))
}

function onPresence() {
  if (!started) return
  const now = Date.now()
  const was = presence
  presence = presenceNow()
  const s = load()
  if (!s || expired(s, now)) {
    if (presence.visible) save(begin(now, "cached", s))
    return
  }
  if (!was.visible && !presence.visible) return
  const cameForward = presence.visible && (!was.visible || (presence.focused && !was.focused))
  let next = cameForward ? show(s, now, myPage, was) : advance(s, now, was)
  next = joinTab(next, tab)
  if (!presence.visible) {
    if (now - next.sentAt >= HIDDEN_SEND_GAP_MS) next = send(next)
    void refreshToken()
  }
  save(next)
}

function onPageHide() {
  if (!started) return
  const s = load()
  if (!s) return
  const now = Date.now()
  const next = leaveTab(presence.visible ? advance(s, now, presence) : s, tab)
  const last = next.tabs.length === 0
  save(send(next, last ? "closed" : undefined, last))
}

function onPageShow(e: PageTransitionEvent) {
  if (!started || !e.persisted) return
  presence = presenceNow()
  const s = load()
  if (s && !expired(s, Date.now())) save(joinTab(s, tab))
}

const ACTIVITY = ["pointerdown", "keydown", "wheel", "touchstart", "mousemove"] as const

function start(page: string) {
  if (started || !owner()) return
  started = true
  myPage = page
  write("session", OLD_STORE, null)
  const now = Date.now()
  presence = presenceNow()
  void refreshToken()
  const fresh = freshLogin()
  const s = load()
  if (fresh || !s || expired(s, now)) {
    save(begin(now, fresh ? "new" : "cached", s && !fresh ? s : null))
  } else {
    const joined = joinTab(s, tab)
    const next = presence.visible
      ? {
          ...show(joined, now, page),
          pageviews: joined.pageviews + 1,
          lastActivity: now,
        }
      : joined
    save(send(next, undefined, true))
  }
  const activity = safe(onActivity)
  const presenceChange = safe(onPresence)
  for (const type of ACTIVITY) addEventListener(type, activity, { passive: true, capture: true })
  addEventListener("scroll", activity, { passive: true, capture: true })
  document.addEventListener("visibilitychange", presenceChange)
  addEventListener("focus", presenceChange)
  addEventListener("blur", presenceChange)
  addEventListener("pagehide", safe(onPageHide))
  addEventListener("pageshow", safe(onPageShow))
}

function pageChanged(page: string) {
  if (!started) return
  const moved = page !== myPage
  myPage = page
  const now = Date.now()
  const s = load()
  if (!s || expired(s, now)) {
    save(begin(now, "cached", s))
    return
  }
  if (!presence.visible || !moved) {
    save(joinTab(s, tab))
    return
  }
  const next = { ...touch(s, now, presence), page }
  save(joinTab({ ...next, pageviews: next.pageviews + 1 }, tab))
}

function end(reason: EndReason) {
  if (!started) return
  const s = load()
  if (!s) return
  const now = Date.now()
  send(presence.visible ? advance(s, now, presence) : s, reason, true)
  save(null)
}

export const startTracking = safe(start)
export const trackPage = safe(pageChanged)
export const endTracking = safe(end)
