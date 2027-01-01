// Taşıtın rengi, kimliğinden. Üç boyutlu model de karar şeridindeki küçük resim de bunu okur (three istemez).
const COUNT = { ship: 4, box: 4, truck: 3, rail: 2, air: 3 }
export function coatOf(s) { let h = 2166136261; for (const c of s.label ?? s.id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; return (Math.imul(h, 1540483477) >>> 16) % COUNT[s.mode] }
