// Değişiklik kaydı: panelin kendi kayıtları + kurgusal geçmiş. Her satır tek cümle: kim, neyi, neyden neye.
import { LOG0 } from "@/data/past.js"
import { app } from "@/data/apps.js"
import { level } from "@/data/levels.js"
import { nameOf } from "./people.js"
import { memo } from "./store.js"

export const KINDS = { yetki: "Yetki", rol: "Rol", kisi: "Kişi", birim: "Organizasyon", baglilik: "Bağlılık", bakim: "Bakım", talep: "Talep", oturum: "Oturum", hata: "Hata", ayar: "Ayar" }
/** Ne değişti */
const subject = (x) => x.what ?? (x.who ? nameOf(x.who) : app(x.app).name)
const text = (v, x) => (x.kind === "yetki" || x.kind === "talep" ? level(v)?.label ?? v : v)
/** [{ id, at, by, kind, subject, app, who, from, to, undone }] yeniden eskiye */
export const history = memo((s) => [...s.log, ...LOG0].map((x) => ({ ...x, subject: subject(x), fromText: x.from == null ? "" : String(text(x.from, x)), toText: x.to == null ? "" : String(text(x.to, x)) })).sort((a, b) => b.at - a.at))
