// Markanın geçmişi: her mühürde şirketler ne giyiyordu. 12 ve 13 kurgu kayıttan, sonrakiler buradan mühürlendikçe saklanır.
import { MARKS } from "../brand/index.js"
import { brand, BRAND0, identity, looks as snaps, sealBrand, team } from "../state/index.js"

const KEYS = ["palette", "signature", "card", "art"]
const P13 = { TYTC: "cini", TYBO: "safran", TYYK: "muhur", TYIZ: "bogaz", TYLJ: "kestane", TYDZ: "gece", TYEN: "zeytin", TYHL: "lale" }
const KUR = { 12: () => ({ palette: "bogaz", signature: "fisilti", card: "kolofon", art: "dalga", mark: "ONCE" }), 13: (c) => ({ palette: P13[c], signature: "antet", card: "pencere", art: P13[c] === "cini" ? "cini" : "topografya", mark: "ONCE" }), 14: (c) => BRAND0.companies[c] }
/** Şirketin o mühürdeki görünüşü: { palette, signature, card, art, mark? } */
export const lookAt = (no, companyId) => snaps.get()[no]?.[companyId] ?? (KUR[no] ?? KUR[14])(companyId)
/** Son mühürden bu yana değişen şirketler */
export const unsealedCompanies = () => { const b = brand(); return MARKS.map((m) => m.companyId).filter((c) => { const was = lookAt(b.no, c); return KEYS.some((k) => was[k] !== b.companies[c][k]) }) }
/** Marka mührünü bas ve o günkü görünüşü sakla → { no, undo } */
export function sealLook(reason) { const r = sealBrand(reason); snaps.set((s) => ({ ...s, [r.no]: brand().companies })); return r }

/** Şirketi temsil eden kişi: Ömer kendi şirketinde, diğerlerinde kadrodaki ilk kişi */
export const faceOf = (companyId) => team().find((p) => p.companyId === companyId)?.id ?? "k1"
/** Temsilcinin kimliği, verilen görünüşle giydirilmiş */
export const wear = (companyId, look) => { const i = identity(faceOf(companyId)); return { ...i, ...Object.fromEntries(KEYS.map((k) => [k, look[k]])), companyId: look.mark ?? i.companyId, banner: null, social: {}, darkSafe: false, hidden: [] } }
