// Sor (⌘K): bul, komut ver, soru sor. Rakamlar yalnız seçicilerden; cevap önce çizimle gelir (desk/Answers.jsx).
import { lazy, Suspense, useMemo } from "react"
import { ME, PEOPLE } from "@tyro/world"
import { day, Face, fold, num, pct, toast } from "@tyro/ui"
import { PALETTES } from "../brand/palettes.js"
import { SIGNATURES } from "../signatures/list.js"
import { campaigns, campaignTotals, cardPath, counts, darkOk, fillPhones, healthOf, identity, makeHolidayCampaign, missingPhones, nextHoliday, printOf, releaseBanners, remind, saveDark, scansOf, seal, setDesign, staleTitles, team, useSign, view } from "./index.js"

const Answer = lazy(() => import("../desk/Answers.jsx"))
const draw = (kind, o) => <Suspense fallback={<div style={{ height: 96 }} />}><Answer kind={kind} {...o} /></Suspense>
const say = (text, undo) => toast(text, { undo: undo ?? undefined })
const LANG = { tr: ["Türkçe", "İmzan Türkçe olsun."], en: ["İngilizce", "İmzan İngilizce olsun."], both: ["İki dilde", "Unvanın iki dilde yazsın."] }

export function useAsk(go) {
  const s = useSign()
  return useMemo(() => {
    const me = identity(ME.id), wear = (patch, text, to) => { const undo = setDesign(ME.id, patch); go(to); say(text, undo) }
    const bayram = () => { const r = makeHolidayCampaign(); if (r) { if (r.undo) say("Afiş hazır", r.undo); go(`kampanya/${r.id}`) } }
    const stamp = () => { const r = seal(); if (r) say(`Mühür ${r.no} yayında`, r.undo); else toast("Önce eksik alanı tamamla", { tone: "bad", action: { label: "Aç", run: () => go(`imza/${me.missing[0]}`) } }) }
    const copy = async () => { const c = await import("../export/clipboard.js"), v = view.get().variant, way = await c.copySignature(await c.readySignature(me, v), me.lang); if (way) toast(way === "rich" ? "İmza panoda" : "Yalnız metin kopyalandı", { action: { label: "Nasıl yapıştırılır", run: () => go("imza/yapistir") } }); else toast("Tarayıcı panoyu açmadı", { tone: "bad" }) }
    const pdf = async () => { const { savePdf } = await import("../export/pdf.js"); await savePdf(me); say("Baskı dosyası indi") }
    const mend = () => { const undos = []; for (const c of healthOf(identity(ME.id))) if (!c.ok) undos.push(healthOf(identity(ME.id)).find((x) => x.id === c.id)?.fix?.run()); say(`${undos.length} yer onarıldı`, () => undos.reverse().forEach((f) => f?.())) }
    const night = () => { view.set((x) => ({ ...x, cut: 0, mailDark: true })); go("imza") }
    const items = [
      { id: "muhurle", group: "Yap", label: "Mühürle", words: "yayınla kaydet onayla", run: stamp },
      { id: "kopyala", group: "Yap", label: "İmzayı kopyala", words: "pano outlook gmail yapıştır", run: copy },
      { id: "kartim", group: "Yap", label: "Dijital kartım", words: "karekod telefon paylaş", run: () => go(cardPath(ME.id)) },
      { id: "bayram", group: "Yap", label: "Bayram afişi hazırla", words: "tatil kampanya", run: bayram },
      { id: "surumler", group: "Yap", label: "Sürümler", words: "eski mühür geçmiş geri dön", run: () => go("masa/surumler") },
      { id: "gece", group: "Yap", label: "Gecede bak", words: "koyu tema karanlık posta", deep: true, run: night },
      { id: "nasil", group: "Yap", label: "Nasıl yapıştırılır", words: "outlook gmail yardım", deep: true, run: () => go("imza/yapistir") },
      ...PALETTES.map((p) => ({ id: `palet-${p.id}`, group: "Palet", label: p.label, words: "palet renk dene", deep: true, run: () => wear({ palette: p.id }, `${p.label} paleti`, "masa") })),
      ...SIGNATURES.map((x) => ({ id: `imza-${x.id}`, group: "İmza", label: x.label, words: "imza tasarım", deep: true, run: () => wear({ signature: x.id }, `${x.label} imzası`, "imza") })),
      ...PEOPLE.map((p) => ({ id: p.id, group: "Kişi", label: p.name, hint: p.role, mark: <Face name={p.name} photo={p.photo} size={22} tip={false} />, deep: true, run: () => go(`ekip/${p.id}`) })),
    ]
    const names = (l) => (l.length > 3 ? `${l.slice(0, 2).map((x) => x.first).join(", ")} ve ${l.length - 2} kişi` : l.map((x) => x.first).join(", ")), at = (l) => l.slice(0, 1).map((x) => `kisi-${x.id}`)
    const answer = (q, t) => {
      const lang = /iki dil|hem turkce|ikisi/.test(t) ? "both" : /ingilizce|english/.test(t) ? "en" : /turkce/.test(t) ? "tr" : null
      if (lang) return { visual: draw("imza", { me: { ...me, lang } }), text: me.lang === lang ? "İmzan zaten böyle." : LANG[lang][1], actions: me.lang === lang ? undefined : [{ label: "Uygula", run: () => wear({ lang }, LANG[lang][0], "imza") }] }
      const p = PALETTES.find((x) => t.split(/\W+/).some((w) => w.startsWith(fold(x.label).split(" ")[0])))
      if (p && /palet|dene|renk|yap/.test(t)) return { visual: draw("palet", { me: { ...me, palette: p.id } }), text: `${p.label} paletinde böyle durur.`, actions: [{ label: "Dene", run: () => wear({ palette: p.id }, `${p.label} paleti`, "masa") }] }
      if (/bayram|tatil/.test(t)) { const h = nextHoliday(); if (!h) return null; return { visual: h.campaign ? draw("afis", { campaign: h.campaign }) : draw("gun", { days: h.days }), text: h.campaign ? `${h.name} afişi hazır, ${h.days} gün var.` : `${h.name} ${day(h.start)}, afişi henüz yok.`, actions: [{ label: h.campaign ? "Aç" : "Hazırla", run: bayram }] } }
      if (/okut|karekod|tarama/.test(t)) { const w = scansOf(ME.id); return { visual: draw("okutma", { weeks: w }), text: `26 haftada okutma. ${num(w.reduce((a, x) => a + x.saved, 0))} kişi rehberine kaydetti.`, actions: [{ label: "Dijital kartım", run: () => go(cardPath(ME.id)) }] } }
      if (/kart/.test(t) && /kac|kald|baski|bit/.test(t) && printOf(ME.id)) { const r = printOf(ME.id), old = r.sealNo !== me.seal?.no; return { visual: draw("deste", { print: r, me }), text: `Basılı kart kaldı${old ? `; üstünde mühür ${r.sealNo} var, eski` : ""}.`, actions: [{ label: "Baskıya hazırla", run: () => go("kartvizit/indir") }] } }
      if (/kart/.test(t) && /indir|goster|ac|pdf|hazir/.test(t)) return { visual: draw("kart", { me }), text: "Kartın baskıya hazır.", actions: [{ label: "PDF indir", run: pdf }, { label: "Kartı aç", run: () => go("kartvizit") }] }
      if (/kopya|yapistir/.test(t)) return { visual: draw("imza", { me }), text: "Outlook ve Gmail'e hazır.", actions: [{ label: "Kopyala", run: copy }, { label: "Nasıl yapıştırılır", run: () => go("imza/yapistir") }] }
      if (/koyu|gece|karanlik/.test(t)) return { visual: draw("imza", { me, dark: true }), text: darkOk(me) ? "İşaretin gecede kendi zemininde." : "İşaretin gecede sönük kalıyor.", actions: [...(darkOk(me) ? [] : [{ label: "Zemine al", run: () => say("Koyu tema onarıldı", saveDark([ME.id])) }]), { label: "Gecede bak", run: night }] }
      if (/saglik|saglam|bozuk|sorun|imzam nasil/.test(t)) { const c = healthOf(me), bad = c.filter((x) => !x.ok); return { visual: draw("saglik", { checks: c }), text: bad.length ? `${bad.map((x) => x.label).join(", ")} bozuk.` : "İmzan her yerde sağlam.", light: bad.length ? [{ before: () => go("imza"), at: "saglik", text: `${bad.length} dilim yerinden çıktı.` }] : undefined, actions: bad.length ? [{ label: "Hepsini onar", run: mend }] : undefined } }
      if (/telefon|cep/.test(t)) { const l = missingPhones(); return l.length ? { visual: draw("kisiler", { people: l.map((id) => identity(id)) }), text: "Cebi boş; numaraları kadroda var.", actions: [{ label: "Tamamla", run: () => say("Telefonlar tamamlandı", fillPhones(l)) }] } : { text: "Herkesin cebi yazılı." } }
      if (/unvan/.test(t) && /kim|degis|eski/.test(t)) { const l = staleTitles().map((id) => identity(id)); return l.length ? { visual: draw("kisiler", { people: l }), text: "Unvanı değişti, mührü eski.", light: [{ before: () => go("ekip"), at: at(l), text: `${l[0].first} artık ${l[0].role}.` }] } : { text: "Bütün unvanlar mühürlü." } }
      if (/afis|kampanya|banner/.test(t)) { const l = campaigns().map((c) => ({ c, ...campaignTotals(c.id) })).filter((x) => x.sent).sort((a, b) => b.rate - a.rate)[0]; return l ? { visual: draw("afis", { campaign: l.c }), text: `En çok tıklanan: %${num(l.rate * 100, 2)}, ${num(l.clicks)} tıklama.`, actions: [{ label: "Afişi aç", run: () => go(`kampanya/${l.c.id}`) }, ...(me.banner && campaigns().find((c) => c.id === me.banner.id)?.phase === "ended" ? [{ label: "Afişimi yenile", run: () => say("Afişin yenilendi", releaseBanners([ME.id])) }] : [])] } : null }
      if (/muhu?r|surum|yayin/.test(t)) return { visual: draw("muhur", { me }), text: me.changed.length ? `${me.changed.length} değişiklik mühür bekliyor.` : me.seal ? `Son mührün ${day(me.seal.at)} tarihli, sağlam.` : "Henüz mührün yok.", actions: [...(me.changed.length && !me.missing.length ? [{ label: "Mühürle", run: stamp }] : []), { label: "Sürümler", run: () => go("masa/surumler") }] }
      if (/kim|ekip|kac kisi|herkes/.test(t)) {
        const c = counts(), want = /eksik/.test(t) ? "eksik" : /guncel/.test(t) && !/degil/.test(t) ? "guncel" : "eski", l = team().filter((x) => x.status === want)
        if (!l.length) return { text: "Kimse geride değil." }
        return { visual: draw("kisiler", { people: l }), text: `${names(l)} ${{ eski: "geride", eksik: "eksik", guncel: "güncel" }[want]}. Ekibin ${pct(c.rate)} kadarı güncel.`, light: [{ before: () => go("ekip", { durum: want }), at: at(l), text: `${l.length} kişi burada.` }], actions: want === "guncel" ? undefined : [{ label: "Hatırlat", run: () => { const r = remind(l.map((x) => x.id)); location.href = r.href; say("Hatırlatma taslağı açıldı", r.undo) } }] }
      }
      return null
    }
    return { items, answer, chips: ["Ekipte kim eski?", "Çini paletini dene", "İmzayı İngilizce yap", "Kartımı indir", "İmzam sağlam mı?", "Bayram afişi hazırla"] }
  }, [s, go])
}
