// Başlangıç yetkileri: panel hiç kullanılmamışken kim neyi açar. Kurgusal geçmiş (oturum, hata) buna göre üretilir.
import { PEOPLE } from "@tyro/world"
import { APP_IDS } from "./apps.js"
import { DEPT_ROLE, OFF, PERSON_ROLE, ROLES, SPECIAL } from "./roles.js"

export const roleOf0 = (p) => PERSON_ROLE[p.id] ?? DEPT_ROLE[p.dept] ?? "misafir"
/** { kişi: { uygulama: düzey } } yalnız şablondan ayrılan hücreler */
export const SPECIAL0 = SPECIAL.reduce((m, [who, app, level]) => { (m[who] ??= {})[app] = level; return m }, {})
const levels = new Map(ROLES.map((r) => [r.id, r.levels]))
export const access0 = new Map(PEOPLE.map((p) => [p.id, { ...levels.get(roleOf0(p)), ...SPECIAL0[p.id] }]))
/** Kişinin başlangıçta açabildiği uygulamalar */
export const opens0 = (id) => (OFF.includes(id) ? [] : APP_IDS.filter((a) => access0.get(id)[a] !== "yok"))
