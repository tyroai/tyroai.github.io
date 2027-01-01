// Sor (⌘K): bul, komut ver, soru sor. Rakamlar yalnız seçicilerden; cevap önce çizimle gelir (desk/Answers.jsx).
// Ekrandaki her ad burada da bulunur: imza parçaları, sosyal görseller, afişler, şirketler, kişiler.
import { lazy, Suspense, useMemo } from "react"
import { COMPANIES, ME, PEOPLE } from "@tyro/world"
import { day, Face, fold, num, pct, toast } from "@tyro/ui"
import { FAMILY, gentle, ownId, pal, PALETTES } from "../brand/palettes.js"
import { CLOSINGS, PARTS, SIGNATURES } from "../signatures/list.js"
import { campaigns, campaignTotals, cardPath, counts, darkOk, fillPhones, healthOf, identity, KEY_LABEL, makeHolidayCampaign, missingPhones, nextHoliday, PHASE, printOf, releaseBanners, remind, saveDark, scansOf, seal, setDesign, stalePrint, staleTitles, surface, team, useSign, view } from "./index.js"

const Answer = lazy(() => import("../desk/Answers.jsx"))
const draw = (kind, o) => <Suspense fallback={<div style={{ height: 96 }} />}><Answer kind={kind} {...o} /></Suspense>
const say = (text, undo) => toast(text, { undo: undo ?? undefined })
const LANG = { tr: ["Türkçe", "İmzan Türkçe olsun."], en: ["İngilizce", "İmzan İngilizce olsun."], both: ["İki dilde", "Unvanın iki dilde yazsın."] }
/** Sosyal'in dört görseli ve onları arayanın yazdığı öteki sözcükler */
const VISUALS = { cover: "kapak banner profil üstü", post: "paylaşım kare", background: "arka plan görüntülü görüşme", avatar: "profil fotoğrafı resmi yuvarlak" }
const visualOf = (t) => (/gonderi(?!l)|paylasim/.test(t) ? "post" : /toplanti|arka ?plan|gorusme/.test(t) ? "background" : /kapa[kg]/.test(t) ? "cover" : /avatar|profil/.test(t) ? "avatar" : /linkedin/.test(t) ? "cover" : null)
/** Kişi neden eksik: "4 kişinin cep numarası yok, 3 imza hiç yayınlanmadı." */
const lacking = (l) => { const n = (f) => l.filter(f).length, tel = n((p) => p.missing.includes("phone")), alan = n((p) => p.missing.length && !p.missing.includes("phone")), hic = n((p) => !p.missing.length); return `${[tel && `${tel} kişinin cep numarası yok`, alan && `${alan} kişinin alanı eksik`, hic && `${hic} imza hiç yayınlanmadı`].filter(Boolean).join(", ")}.` }

export function useAsk(go) {
  const s = useSign()
  return useMemo(() => {
    const me = identity(ME.id), late = team().filter((p) => p.status !== "guncel"), wear = (patch, text, to) => { const undo = setDesign(ME.id, patch); go(to); say(text, undo) }
    const bayram = () => { const r = makeHolidayCampaign(); if (r) { if (r.undo) say("Afiş hazır", r.undo); go(`kampanya/${r.id}`) } }
    const stamp = () => { const r = seal(); if (r) say(`Sürüm ${r.no} yayında`, r.undo); else toast("Önce eksik alanı tamamla", { tone: "bad", action: { label: "Aç", run: () => go(`imza/${me.missing[0]}`) } }) }
    const copy = async () => { const c = await import("../export/clipboard.js"), v = view.get().variant, way = await c.copySignature(await c.readySignature(me, v), me.lang); if (way) toast(way === "rich" ? "İmza panoda" : "Yalnız metin kopyalandı", { action: { label: "Nasıl yapıştırılır", run: () => go("imza/yapistir") } }); else toast("Tarayıcı panoyu açmadı", { tone: "bad" }) }
    const pdf = async () => { const { savePdf } = await import("../export/pdf.js"); await savePdf(me); say("Baskı dosyası indi") }
    const png = async (k) => { try { const { savePng } = await import("../export/png.js"); say(`${await savePng(me, k)} indi`) } catch { toast("Görsel hazırlanamadı", { tone: "bad" }) } }
    const mend = () => { const undos = []; for (const c of healthOf(identity(ME.id))) if (!c.ok) undos.push(healthOf(identity(ME.id)).find((x) => x.id === c.id)?.fix?.run()); say(`${undos.length} yer onarıldı`, () => undos.reverse().forEach((f) => f?.())) }
    const night = () => { view.set((x) => ({ ...x, cut: 0, mailDark: true })); go("imza") }
    const nudge = (l) => { const r = remind(l.map((x) => x.id)); location.href = r.href; say("Hatırlatma taslağı açıldı", r.undo) }
    const items = [
      { id: "muhurle", group: "Yap", label: "Mühürle", words: "yayınla kaydet onayla", run: stamp },
      { id: "kopyala", group: "Yap", label: "İmzayı kopyala", words: "pano outlook gmail yapıştır", run: copy },
      { id: "kartim", group: "Yap", label: "Dijital kartım", words: "karekod qr telefon paylaş", run: () => go(cardPath(ME.id)) },
      { id: "bayram", group: "Yap", label: "Bayram afişi hazırla", words: "tatil kampanya", run: bayram },
      { id: "surumler", group: "Yap", label: "Sürümler", words: "eski mühür geçmiş geri dön", run: () => go("masa/surumler") },
      late.length > 0 && { id: "hatirlat", group: "Yap", label: "Hatırlat", hint: `${late.length} kişi`, words: "hatırlatma uyar e-posta taslak ekip", deep: true, run: () => nudge(late) },
      { id: "gece", group: "Yap", label: "Gecede bak", words: "koyu tema karanlık posta", deep: true, run: night },
      { id: "duzenle", group: "Yap", label: "İmzayı düzenle", words: "değiştir bilgi telefon unvan yaz form", run: () => go("imza/duzenle") },
      { id: "kendi-renk", group: "Palet", label: "Kendi rengin", words: "renk özel seç kod hex çark", deep: true, run: () => go("imza/duzenle", { sekme: "renk" }) },
      ...FAMILY.map((f) => ({ id: `palet-${f.id}`, group: "Palet", label: `tyro ${f.label} rengi`, words: "palet renk dene", deep: true, run: () => wear({ palette: f.id }, `${f.label} paleti`, "masa") })),
      { id: "nasil", group: "Yap", label: "Nasıl yapıştırılır", words: "outlook gmail yardım", deep: true, run: () => go("imza/yapistir") },
      ...Object.entries(VISUALS).map(([k, words]) => { const f = surface(k); return { id: `gorsel-${k}`, group: "Sosyal", label: f.label, hint: `${f.w} × ${f.h}`, words: `görsel indir ${words}`, deep: true, run: () => go(`sosyal/${k}`) } }),
      ...PALETTES.map((p) => ({ id: `palet-${p.id}`, group: "Palet", label: p.label, words: "palet renk dene", deep: true, run: () => wear({ palette: p.id }, `${p.label} paleti`, "masa") })),
      ...SIGNATURES.map((x) => ({ id: `imza-${x.id}`, group: "Tasarım", label: x.label, words: "imza tasarım", deep: true, run: () => wear({ signature: x.id }, `${x.label} imzası`, "imza") })),
      ...Object.entries(PARTS).map(([k, label]) => ({ id: `alan-${k}`, group: "İmza", label: k === "linkedin" ? "LinkedIn adresi" : label, words: "alan değiştir düzelt", deep: true, run: () => go(`imza/${k}`) })),
      ...campaigns().map((c) => ({ id: `afis-${c.id}`, group: "Kampanya", label: c.title, hint: PHASE[c.phase], words: "afiş banner", deep: true, run: () => go(`kampanya/${c.id}`) })),
      ...COMPANIES.map((c) => ({ id: `marka-${c.id}`, group: "Marka", label: c.short, words: "şirket logo işaret marka", deep: true, run: () => go(`marka/${c.id}`) })),
      ...PEOPLE.map((p) => ({ id: p.id, group: "Kişi", label: p.name, hint: p.role, mark: <Face name={p.name} photo={p.photo} size={22} tip={false} />, deep: true, run: () => go(`ekip/${p.id}`) })),
    ].filter(Boolean)
    const names = (l) => (l.length > 3 ? `${l.slice(0, 2).map((x) => x.first).join(", ")} ve ${l.length - 2} kişi` : l.map((x) => x.first).join(", ")), at = (l) => l.slice(0, 1).map((x) => `kisi-${x.id}`)
    const answer = (q, t) => {
      const lang = /iki dil|hem turkce|ikisi/.test(t) ? "both" : /ingilizce|english/.test(t) ? "en" : /turkce/.test(t) ? "tr" : null
      if (lang) return { visual: draw("imza", { me: { ...me, lang } }), text: me.lang === lang ? "İmzan zaten böyle." : LANG[lang][1], actions: me.lang === lang ? undefined : [{ label: "Uygula", run: () => wear({ lang }, LANG[lang][0], "imza") }] }
      const hex = /#[0-9a-f]{6}\b/i.exec(q)?.[0], own = hex && ownId(hex)
      if (own) return { visual: draw("palet", { me: { ...me, palette: own } }), text: gentle(hex).moved ? "Beyazda okunsun diye biraz koyulaştı." : "Kendi renginle böyle durur.", actions: [{ label: "Uygula", run: () => wear({ palette: own }, pal(own).label, "imza") }] }
      const bye = /kapanis|saygilarimla|iyi calismalar|sevgiler|tesekkur/.test(t) && (CLOSINGS.find((c) => t.includes(fold(c.tr))) ?? CLOSINGS[0])
      if (bye) return { visual: draw("imza", { me: { ...me, closing: bye.id } }), text: "Kapanış imzanın üstünde durur.", actions: [{ label: me.lang === "en" ? bye.en : bye.tr, run: () => wear({ closing: bye.id }, "Kapanış", "imza") }, { label: "Başkası", run: () => go("imza/closing") }] }
      if (/duzenle|(bilgi|telefon|cep|numara|unvan|eposta|adres).*(degis|duzelt|guncelle)/.test(t)) return { visual: draw("imza", { me }), text: "İmzada değişecek yere dokun.", actions: [{ label: "Düzenle", run: () => go("imza/duzenle") }] }
      const p = PALETTES.find((x) => t.split(/\W+/).some((w) => w.startsWith(fold(x.label).split(" ")[0])))
      if (p && /palet|dene|renk|yap/.test(t)) return { visual: draw("palet", { me: { ...me, palette: p.id } }), text: `${p.label} paletinde böyle durur.`, actions: [{ label: "Dene", run: () => wear({ palette: p.id }, `${p.label} paleti`, "masa") }] }
      const k = visualOf(t)
      if (k) { const f = surface(k); return { visual: draw("gorsel", { me, k }), text: `${f.label}, ${f.w} × ${f.h}.`, actions: [{ label: "İndir", run: () => png(k) }, { label: "Aç", run: () => go(`sosyal/${k}`) }] } }
      if (/sosyal|gorsel/.test(t)) return { visual: draw("duvar", { me }), text: "Dört görsel, hepsi aynı eserden.", actions: [{ label: "4 indir", run: () => png(Object.keys(VISUALS)) }, { label: "Aç", run: () => go("sosyal") }] }
      if (/bayram|tatil/.test(t)) { const h = nextHoliday(); if (!h) return null; return { visual: h.campaign ? draw("afis", { campaign: h.campaign }) : draw("gun", { days: h.days }), text: h.campaign ? `${h.name} afişi hazır, ${h.days} gün var.` : `${h.name} ${day(h.start)}, afişi henüz yok.`, actions: [{ label: h.campaign ? "Aç" : "Hazırla", run: bayram }] } }
      if (/okut|karekod|tarama/.test(t)) { const w = scansOf(ME.id); return { visual: draw("okutma", { weeks: w }), text: `26 haftada okutma. ${num(w.reduce((a, x) => a + x.saved, 0))} kişi rehberine kaydetti.`, actions: [{ label: "Dijital kartım", run: () => go(cardPath(ME.id)) }] } }
      if (/kart/.test(t) && /kac|kald|baski|bit/.test(t) && printOf(ME.id)) { const old = stalePrint(ME.id); return { visual: draw("deste", { print: printOf(ME.id), me }), text: old.length ? `${KEY_LABEL[old[0]]} eskidi, yenisini bas.` : "Bilgi geçerli, elindekileri dağıtabilirsin.", actions: [old.length ? { label: "Baskıya hazırla", run: () => go("kartvizit/indir") } : { label: "Desteyi aç", run: () => go("kartvizit/deste") }] } }
      if (/kart/.test(t) && /indir|goster|ac|pdf|hazir/.test(t)) return { visual: draw("kart", { me }), text: "Kartın baskıya hazır.", actions: [{ label: "PDF indir", run: pdf }, { label: "Kartı aç", run: () => go("kartvizit") }] }
      if (/kopya|yapistir/.test(t)) return { visual: draw("imza", { me }), text: "Yeni ve eski Outlook'a, Gmail'e hazır.", actions: [{ label: "Kopyala", run: copy }, { label: "Nasıl yapıştırılır", run: () => go("imza/yapistir") }] }
      if (/koyu|gece|karanlik/.test(t)) return { visual: draw("imza", { me, dark: true }), text: darkOk(me) ? "İşaretin gecede kendi zemininde." : "İşaretin gecede sönük kalıyor.", actions: [...(darkOk(me) ? [] : [{ label: "Zemine al", run: () => say("Koyu tema onarıldı", saveDark([ME.id])) }]), { label: "Gecede bak", run: night }] }
      if (/saglik|saglam|bozuk|sorun|imzam nasil/.test(t)) { const c = healthOf(me), bad = c.filter((x) => !x.ok); return { visual: draw("saglik", { checks: c }), text: bad.length ? `${bad.map((x) => x.label).join(", ")} bozuk.` : "İmzan her yerde sağlam.", light: bad.length ? [{ before: () => go("imza"), at: "saglik", text: `${bad.length} dilim yerinden çıktı.` }] : undefined, actions: bad.length ? [{ label: "Hepsini onar", run: mend }] : undefined } }
      if (/telefon|cep/.test(t)) { const l = missingPhones(); return l.length ? { visual: draw("kisiler", { people: l.map((id) => identity(id)) }), text: "Cep numarası eksik; kadroda var.", actions: [{ label: "Tamamla", run: () => say("Telefonlar tamamlandı", fillPhones(l)) }] } : { text: "Herkesin cep numarası tamam." } }
      if (/unvan/.test(t) && /kim|degis|eski/.test(t)) { const l = staleTitles().map((id) => identity(id)); return l.length ? { visual: draw("kisiler", { people: l }), text: "Unvanı değişti, yayındaki imzası eski.", light: [{ before: () => go("ekip"), at: at(l), text: `${l[0].first} artık ${l[0].role}.` }] } : { text: "Bütün unvanlar güncel." } }
      if (/afis|kampanya|banner/.test(t)) { const l = campaigns().map((c) => ({ c, ...campaignTotals(c.id) })).filter((x) => x.sent).sort((a, b) => b.rate - a.rate)[0]; return l ? { visual: draw("afis", { campaign: l.c }), text: `En çok tıklanan: %${num(l.rate * 100, 2)}, ${num(l.clicks)} tıklama.`, actions: [{ label: "Afişi aç", run: () => go(`kampanya/${l.c.id}`) }, ...(me.banner && campaigns().find((c) => c.id === me.banner.id)?.phase === "ended" ? [{ label: "Afişimi yenile", run: () => say("Afişin yenilendi", releaseBanners([ME.id])) }] : [])] } : null }
      if (/muhu?r|surum|yayin/.test(t)) return { visual: draw("muhur", { me }), text: me.changed.length ? `${me.changed.length} değişiklik yayına çıkmayı bekliyor.` : me.seal ? `Yayındaki sürümün ${day(me.seal.at)} tarihli, güncel.` : "Henüz yayında değilsin.", actions: [...(me.changed.length && !me.missing.length ? [{ label: "Mühürle", run: stamp }] : []), { label: "Sürümler", run: () => go("masa/surumler") }] }
      if (/kim|ekip|kac kisi|kisiler|herkes|eksik|geride|guncel|eski|hatirlat|uyar/.test(t)) {
        const c = counts(), want = /eksik/.test(t) ? "eksik" : /guncel/.test(t) && !/degil/.test(t) ? "guncel" : /hatirlat|uyar/.test(t) && !/eski|geride/.test(t) ? null : "eski", l = want ? team().filter((x) => x.status === want) : late
        if (!l.length) return { text: { eksik: "Kimsenin eksiği yok.", guncel: "Henüz kimse güncel değil." }[want] ?? "Herkes güncel." }
        const tel = want === "eksik" ? missingPhones() : []
        return { visual: draw("kisiler", { people: l }), text: want === "eksik" ? lacking(l) : want ? `${names(l)} ${want === "eski" ? "geride" : "güncel"}. Ekibin ${pct(c.rate)} kadarı güncel.` : `${c.eski} kişi eski, ${c.eksik} kişi eksik.`, light: want ? [{ before: () => go("ekip", { durum: want }), at: l.slice(0, 24).map((x) => `kisi-${x.id}`), text: `${l.length} kişi burada.` }] : undefined, actions: want === "guncel" ? undefined : [...(tel.length ? [{ label: "Numaraları tamamla", run: () => say("Telefonlar tamamlandı", fillPhones(tel)) }] : []), { label: "Hatırlat", run: () => nudge(l) }] }
      }
      return null
    }
    return { items, answer, chips: ["Ekipte kim eski?", "LinkedIn kapağını indir", "Çini paletini dene", "İmzayı İngilizce yap", "İmzam sağlam mı?", "Bayram afişi hazırla"] }
  }, [s, go])
}
