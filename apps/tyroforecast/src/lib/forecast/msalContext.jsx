import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  initMsal,
  getActiveAccount,
  loginRedirect,
  logout as msalLogout,
  loginRedirectSilent,
  ssoBlockedReason,
  markSsoUnavailable,
  clearSsoRetryState,
  takeRedirectError,
  readLoginHintFromUrl,
  stripLoginHintFromUrl,
  MSAL_ENABLED,
} from './dataverseService.js'

const MsalCtx = createContext(null)

// ────────────────────────────────────────────────────────────────────────────
// Sessiz SSO denemesi — Entra oturumu varsa kullanıcıya hiçbir şey sormadan içeri
// alır: tam sayfa prompt=none yönlendirmesi (kısa bir flicker).
//
// Gizli iframe (ssoSilent) KULLANILMIYOR — sebebi dataverseService.js'de
// loginRedirectSilent üzerindeki notta.
//
// BURADAKİ HATALAR BEKLENEN SONUÇLARDIR — kullanıcıya gösterilmez, sadece loglanır
// ve Login ekranına düşülür. setError() bu yolda ASLA çağrılmamalı.
// ────────────────────────────────────────────────────────────────────────────
async function trySilentSso(redirectErr) {
  // Redirect'ten HERHANGİ bir hata ile döndüysek az önce bir giriş denemesi
  // başarısız olmuş demektir — sessiz deneme yapmak sonsuz yönlendirme döngüsü olur.
  // (prompt=none reddi login_required verir; kullanıcı Entra'da vazgeçerse
  // access_denied gelir — ikisinde de tekrar denememeliyiz.)
  if (redirectErr) {
    console.log('[MSAL] Önceki yönlendirme hata döndü:', redirectErr?.errorCode || '?', '→ Bağlan ekranı')
    markSsoUnavailable()
    return null
  }

  const blocked = ssoBlockedReason()
  if (blocked) {
    console.log('[MSAL] Sessiz SSO atlandı:', blocked)
    return null
  }

  const hint = readLoginHintFromUrl()
  stripLoginHintFromUrl()

  // Başarılıysa sayfa Entra'ya gidip geri döner ve bu promise hiç resolve olmaz;
  // dönüşte handleRedirectPromise hesabı üretir.
  try {
    await loginRedirectSilent(hint)
  } catch (e) {
    console.log('[MSAL] Sessiz SSO başlatılamadı:', e?.errorCode || e?.message || e)
  }
  return null
}

export function MsalProvider({ children }) {
  const [ready, setReady] = useState(false)
  const [account, setAccount] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    let mounted = true
    console.log('[MSAL] Provider mounting. enabled =', MSAL_ENABLED, '| origin =', window.location.origin)
    if (!MSAL_ENABLED) {
      console.warn('[MSAL] Disabled — VITE_AZURE_CLIENT_ID / VITE_AZURE_TENANT_ID not set')
      if (mounted) setReady(true)
      return
    }
    // ready, sessiz SSO denemesi bitene KADAR false kalır. Aksi halde App.tsx
    // gate'i (!ready → loader, !account → Login) önce Login'i render eder, SSO
    // başarılı olunca dashboard'a atlar — belirgin bir flash olurdu.
    ;(async () => {
      try {
        await initMsal()
        const redirectErr = takeRedirectError()
        let acc = getActiveAccount()
        console.log('[MSAL] Init OK. activeAccount =', acc?.username || '(none)')

        if (!acc) acc = await trySilentSso(redirectErr)
        // Hesap tek seferde set edilir — iki kez set etmek tüketicilerin
        // (SalesForecastPage/PricingPage) fetch effect'lerini tekrar tetikler.
        if (!mounted) return
        // Yalnızca tekrar-deneme durumu sıfırlanır. Bilinçli çıkış işareti burada
        // SİLİNMEZ: hesap, çıkış yapılmamış BAŞKA bir sekmenin cache'inden gelmiş
        // olabilir; o sekmenin yenilenmesi kullanıcının çıkışını iptal etmemeli.
        if (acc) clearSsoRetryState()
        setAccount(acc)
        setReady(true)
      } catch (e) {
        console.error('[MSAL] init failed', e)
        if (mounted) {
          setError(e)
          setReady(true)
        }
      }
    })()
    return () => {
      mounted = false
    }
  }, [])

  const login = useCallback(async () => {
    if (!MSAL_ENABLED) {
      throw new Error('MSAL is not configured. Check VITE_AZURE_* env vars.')
    }
    setError(null)
    console.log('[MSAL] login() → redirecting to Microsoft sign-in…')
    try {
      // Full-page redirect flow — matches the working TYRO-WMSAgent pattern.
      // Microsoft will redirect back to redirectUri with #code=… and
      // handleRedirectPromise() (called in initMsal) will pick it up.
      await loginRedirect()
      // This promise resolves only if redirect was cancelled
      return undefined
    } catch (e) {
      console.error('[MSAL] loginRedirect FAILED:', e)
      const code = e?.errorCode || e?.name || 'unknown'
      const msg = e?.errorMessage || e?.message || String(e)
      const wrapped = new Error(`[${code}] ${msg}`)
      setError(wrapped)
      throw wrapped
    }
  }, [])

  const logout = useCallback(async () => {
    if (!account) return
    try {
      await msalLogout(account)
    } finally {
      setAccount(null)
    }
  }, [account])

  return (
    <MsalCtx.Provider value={{ ready, account, login, logout, error, enabled: MSAL_ENABLED }}>
      {children}
    </MsalCtx.Provider>
  )
}

export function useMsal() {
  const ctx = useContext(MsalCtx)
  if (!ctx) {
    throw new Error('useMsal must be used inside <MsalProvider>')
  }
  return ctx
}
