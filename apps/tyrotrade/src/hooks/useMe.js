import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { isMsalConfigured, ensureMsalInitialized } from "@/lib/msal"
import { currentUser as mockUser } from "@/data/user"

function initialsFromName(name) {
  if (!name) return ""
  const parts = name.trim().split(/\s+/)
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("")
}

function photoCacheKey(account) {
  return `tyrotrade-photo-${account?.homeAccountId ?? "unknown"}`
}

function readCachedPhoto(account) {
  if (typeof window === "undefined" || !account) return undefined
  const v = window.localStorage.getItem(photoCacheKey(account))
  if (v === null) return undefined
  if (v === "none") return null
  return v
}

function writeCachedPhoto(account, value) {
  if (typeof window === "undefined" || !account) return
  try {
    window.localStorage.setItem(photoCacheKey(account), value ?? "none")
  } catch {
  }
}

async function fetchGraphPhoto(account, instance) {
  await ensureMsalInitialized()
  const tokenResp = await instance.acquireTokenSilent({
    scopes: ["User.Read"],
    account,
  })
  const res = await fetch("https://graph.microsoft.com/v1.0/me/photo/$value", {
    headers: { Authorization: `Bearer ${tokenResp.accessToken}` },
  })
  if (!res.ok) return null
  const blob = await res.blob()
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onloadend = () => resolve(typeof reader.result === "string" ? reader.result : null)
    reader.onerror = reject
    reader.readAsDataURL(blob)
  })
}

export function useMe() {
  const { accounts, instance } = useMsal()
  const account = accounts[0]

  const [photoUrl, setPhotoUrl] = useState(() =>
    isMsalConfigured && account ? readCachedPhoto(account) ?? null : null,
  )

  useEffect(() => {
    if (!isMsalConfigured || !account) {
      setPhotoUrl(null)
      return
    }
    const cached = readCachedPhoto(account)
    if (cached !== undefined) {
      setPhotoUrl(cached)
      return
    }
    let cancelled = false
    fetchGraphPhoto(account, instance)
      .then((dataUrl) => {
        if (cancelled) return
        writeCachedPhoto(account, dataUrl)
        setPhotoUrl(dataUrl)
      })
      .catch(() => {
        if (!cancelled) setPhotoUrl(null)
      })
    return () => {
      cancelled = true
    }
  }, [account, instance])

  if (!isMsalConfigured || !account) return { ...mockUser, photoUrl: null }

  const fullName = account.name || account.username || mockUser.fullName
  const firstName = fullName.split(/\s+/)[0]

  return {
    name: firstName,
    fullName,
    initials: initialsFromName(fullName) || mockUser.initials,
    email: account.username || mockUser.email,
    title: mockUser.title,
    photoUrl,
  }
}
