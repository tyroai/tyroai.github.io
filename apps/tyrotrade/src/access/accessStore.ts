import { fetchSecurityRowFor } from "@/access/securityClient";
import { normalizeUpn, parseSecurityRow, type SecurityRow } from "@/access/securityTable";
import { readBootCache } from "@/lib/bootCache";

/**
 * Oturumun yetki satırı — modül düzeyinde TEK kopya.
 *
 * `useAccess` onlarca bileşende çağrılıyor (sidebar, arama, komut paleti, sayfalar); her biri
 * kendi isteğini atsaydı açılışta aynı satır onlarca kez çekilirdi. Depo kimlik başına bir kez
 * yükler, herkes aynı sonucu okur (`useSyncExternalStore`).
 *
 * Dört durum ve ayrımları bilinçli ("soramadık ≠ yok"):
 *   loading  henüz sorulmadı / yanıt bekleniyor → kapı bekler, hiçbir şey çizmez
 *   ready    satır var → profil satırdan kurulur
 *   missing  satır YOK → kişi tyroTrade'e yetkili değil (kapı ekranı)
 *   error    sorulamadı (ağ, oturum, tyro'de rol yok) → "yetkin yok" DEMEZ, tekrar denetir
 *
 * Kalıcı depoya yazılmaz: satır her açılışta tazelenir, yani yöneticinin kaldırdığı yetki bir
 * sonraki yüklemede geçerli olur. Çıkışta silinir (`src/lib/msal.js`).
 */

export type AccessStatus = "loading" | "ready" | "missing" | "error";

export interface AccessState {
  /** Hangi oturum için (küçük harf UPN). */
  upn: string;
  status: AccessStatus;
  row: SecurityRow | null;
  error: Error | null;
}

const INITIAL: AccessState = { upn: "", status: "loading", row: null, error: null };

let state: AccessState = INITIAL;
let seq = 0;
const listeners = new Set<() => void>();

function set(next: AccessState) {
  state = next;
  for (const fn of listeners) fn();
}

export function getAccessState(): AccessState {
  return state;
}

export function subscribeAccess(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/**
 * Oturum kimliği → tabloda aranacak adres (küçük harf UPN). Entra girişi her zaman UPN
 * döndürüyor ve tablo UPN taşıyor; ölçüldü: tablodaki her adres Entra'da giriş adresi olarak
 * var, eski kütüğün takma adlarının hiçbiri ayrı bir hesap değil. Bu yüzden ek bir adres
 * eşlemesi (eski `people.ts` takma adları) gerekmiyor.
 */
export function lookupUpn(identity: string | null | undefined): string {
  return normalizeUpn(identity);
}

/** Hatadan sonra kendiliğinden yeniden deneme aralığı; elle "Tekrar dene" (`force`) beklemez. */
const ERROR_RETRY_MS = 30_000;
let lastErrorAt = 0;

/** Satırı yükler; aynı kimlik için yükleme sürüyor ya da bitmişse bir şey yapmaz. */
export function loadAccessRow(identity: string | null | undefined, force = false): void {
  const upn = lookupUpn(identity);
  if (!upn) return;
  if (!force && state.upn === upn && state.status !== "error") return;
  // Hata ekranı da `useAccess` çağırıyor: her mount'ta yeniden denemek kapıyı yükleniyor ↔ hata
  // arasında sonsuz döngüye sokuyordu (ölçüldü: saniyede ~2.900 istek). Kendiliğinden deneme seyrek.
  if (!force && state.upn === upn && state.status === "error" && Date.now() - lastErrorAt < ERROR_RETRY_MS) return;
  const token = ++seq;
  // Canlıda saklı açılış verisi varsa kapı HEMEN açılır; güncel satır gelince yerine geçer. Okuma
  // düşerse saklı satırla devam edilir (veri istekleri sunucuda ayrıca denetlenir).
  const cached = import.meta.env.DEV ? null : (readBootCache(upn) as { row?: Record<string, unknown> } | null)?.row;
  const stale = cached ? parseSecurityRow(cached) : null;
  set(stale ? { upn, status: "ready", row: stale, error: null } : { upn, status: "loading", row: null, error: null });
  fetchSecurityRowFor(upn, force).then(
    (row) => {
      if (token !== seq) return;
      set({ upn, status: row ? "ready" : "missing", row, error: null });
    },
    (err: unknown) => {
      if (token !== seq || stale) return;
      lastErrorAt = Date.now();
      set({ upn, status: "error", row: null, error: err instanceof Error ? err : new Error(String(err)) });
    },
  );
}

/** Yönetici kendi satırını Güvenlik sayfasından değiştirdiğinde profil hemen tazelensin. */
export function replaceOwnRow(row: SecurityRow | null): void {
  if (!state.upn) return;
  if (row && normalizeUpn(row.upn) !== state.upn) return;
  seq++;
  set({ upn: state.upn, status: row ? "ready" : "missing", row, error: null });
}

/** Çıkışta: bir sonraki oturum öncekinin yetkisini görmesin. */
export function clearAccessState(): void {
  seq++;
  set(INITIAL);
}
