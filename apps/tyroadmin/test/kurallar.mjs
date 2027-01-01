// node apps/tyroadmin/test/kurallar.mjs   ·   SETI=tarim node …   ·   BUGUN=2027-03-15 node …
// Özetler listeyle aynı kayıttan mı, yetki kuralı tek mi, talep onayı ve geri alma deftere işliyor mu, öneriler gerçek mi?
import assert from "node:assert/strict"
import { open } from "./yukle.mjs"

const { load } = await open()
const S = await load("/src/state/index.js"), I = await load("/src/state/insights.jsx"), A = await load("/src/state/ask.jsx"), Y = await load("@tyro/brand/tyroYonetim.js")
const { users, sessions, sessionsOf, daily, todaySum, liveIn, liveOf, flows, punch, errors, openErrors, errorDays, errorApps, errorsOf, requests, history, units, holders, firms, roles, reports, teamSize, chain, canMove, setLevel, setLevels, setRole, saveRole, approve, reject, setClosed, setOff, invite, moveTo, assign, setError, setSetting, setTips, setDomains, preview, previewRole, previewTemplate, levelOf, isSpecial, lockOf, userOf, app, APPS, undo, store, setting, domains, closedOf, tips, DAYS, NOW, TODAY } = S
const sum = (a, f) => a.reduce((n, x) => n + f(x), 0), led = () => Y.yonetim()
let n = 0
const ok = (ad, f) => { f(); n++; console.log("  tamam ", ad) }

ok("kadro: herkes bir kez, kimse gerçek değil", () => {
  const all = users(); assert.ok(all.length > 60); assert.equal(new Set(all.map((u) => u.id)).size, all.length)
  for (const u of all) { assert.ok(u.mail.endsWith(".example"), u.mail); assert.ok(u.bossId === null || userOf(u.bossId), `${u.name} boşa bağlı`) }
  assert.equal(all.filter((u) => u.bossId === null).length, 1)
})
ok("organizasyon: birimler, şirketler ve ağaç aynı kişileri sayar", () => {
  const all = users().length
  assert.equal(sum(units(), (g) => g.people.length), all); assert.equal(sum(firms(), (f) => f.people.length), all); assert.equal(sum(firms(), (f) => sum(f.offices, (o) => o.people.length)), all)
  const top = users().find((u) => u.bossId === null); assert.equal(teamSize(top.id), all - 1)
  for (const u of users()) assert.equal(chain(u.id)[0].id, top.id)
})
ok("oturumlar: gün gün toplam = liste, bugün = bugünün listesi", () => {
  const list = sessions(), d = daily()
  assert.equal(sum(d, (x) => x.n), list.filter((s) => s.at >= DAYS[0].getTime()).length)
  const t = list.filter((s) => s.at >= TODAY.getTime()); assert.equal(todaySum().n, t.length); assert.equal(todaySum().people, new Set(t.map((s) => s.who)).size)
  assert.equal(sum(punch(list).flat(), (x) => x.length), list.length)
  assert.equal(sum(users(), (u) => sessionsOf(u.id).length), list.length)
  assert.equal(sum(APPS, (a) => liveIn(a.id).length) + liveIn("admin").length, sum([...liveOf().values()], (x) => x.length))
  for (const s of list) { assert.ok(s.end === null || s.end > s.at); assert.ok(s.at <= NOW); if (s.app !== "admin") assert.ok(flows()[s.app]) }
})
ok("oturum yalnız açabildiği uygulamada", () => { for (const s of sessions().filter((x) => !x.here && !x.odd).slice(0, 1500)) assert.notEqual(userOf(s.who).levels[s.app], "yok", `${s.who} ${s.app}`) })
ok("şüpheli girişin nedeni yazılı", () => { const o = sessions().filter((s) => s.odd); assert.ok(o.length >= 2); for (const s of o) assert.ok(s.odd.text.length > 10) })
ok("hatalar: özet = kayıt, her yerde aynı toplam", () => {
  const all = errors(), total = sum(all, (e) => e.n)
  for (const e of all) { assert.equal(e.n, e.hits.length); assert.equal(e.people.length, new Set(e.hits.map((h) => h.who)).size); assert.equal(sum(e.days, (x) => x), e.n) }
  assert.equal(sum(errorDays(), (d) => d.n), total); assert.equal(sum(errorApps(), (a) => a.n), total); assert.equal(sum(errorApps(), (a) => a.open), openErrors().length)
  for (const u of users().slice(0, 20)) assert.equal(errorsOf(u.id).length, all.filter((e) => e.people.includes(u.id)).length)
})
ok("yetki: kişi şablondan başlar, farklıysa özel", () => {
  const by = new Map(roles().map((r) => [r.id, r]))
  for (const u of users()) for (const a of APPS) { const t = by.get(u.roleId).levels[a.id]; assert.equal(levelOf(u.id, a.id), u.levels[a.id]); if (!u.off && a.id !== "tyro") assert.equal(isSpecial(u.id, a.id), u.levels[a.id] !== t, `${u.id} ${a.id}`) }
  const h = holders(); for (const a of APPS) assert.equal(["yonetir", "duzenler", "gorur", "yok"].reduce((m, l) => m + (h[a.id]?.[l]?.length ?? h[a.id]?.[l] ?? 0), 0), users().length)
})
ok("kilitler: kendi yöneticiliği ve ana uygulama kapanmaz", () => {
  for (const a of APPS) if (lockOf("k1", a.id)) assert.equal(setLevel("k1", a.id, "yok") && levelOf("k1", a.id), null)
  assert.equal(setLevel("k4", "tyro", "yok"), null); assert.notEqual(levelOf("k4", "tyro"), "yok")
  assert.equal(setOff(["k1"], true), null); assert.equal(setRole(["k1"], "misafir"), null); assert.equal(userOf("k1").roleId, "yonetici")
})
ok("tek yetki deftere yazılır, geri alınır, kayda düşer", () => {
  const was = levelOf("k4", "trade"), to = was === "yok" ? "gorur" : "yok", rows = history().length, back = setLevel("k4", "trade", to)
  assert.equal(levelOf("k4", "trade"), to); assert.equal(led().access.k4.trade, to); assert.equal(history().length, rows + 1); assert.equal(history()[0].toText, to === "yok" ? "Yok" : "Görür")
  back(); assert.equal(levelOf("k4", "trade"), was); assert.ok(history()[0].undone)
})
ok("Ömer'in Trade'i kapanır, defter kapıyı gösterir", () => { const back = setLevel("k1", "trade", "yok"); assert.ok(back); assert.equal(led().access.k1.trade, "yok"); back(); assert.notEqual(led().access.k1?.trade, "yok") })
ok("toplu rol: ön izleme ile sonuç aynı, özel yetki korunur", () => {
  const ids = users().filter((u) => u.dept === "Satış" && !u.admin).map((u) => u.id), plan = previewRole(ids, "misafir"), was = new Map(ids.map((id) => [id, { ...userOf(id).levels }])), back = setRole(ids, "misafir")
  const changed = ids.flatMap((id) => APPS.filter((a) => was.get(id)[a.id] !== levelOf(id, a.id)).map((a) => `${id}${a.id}`)).sort()
  assert.deepEqual(changed, plan.rows.map((r) => `${r.id}${r.app}`).sort()); back(); for (const id of ids) assert.deepEqual(userOf(id).levels, was.get(id))
})
ok("şablon değişince ön izlemedeki kişiler etkilenir", () => {
  const r = roles().find((x) => x.id === "pazarlama"), lv = { ...r.levels, trade: r.levels.trade === "yok" ? "gorur" : "yok" }, plan = previewTemplate("pazarlama", lv), was = new Map(users().map((u) => [u.id, u.levels.trade])), back = saveRole("pazarlama", { levels: lv })
  assert.deepEqual(users().filter((u) => was.get(u.id) !== u.levels.trade).map((u) => u.id).sort(), [...plan.people].sort()); back()
})
ok("talep onayı yetki verir, talebi düşürür, geri alınca ikisi de döner", () => {
  const r = requests()[0], k = requests().length, back = approve(r.id)
  assert.equal(levelOf(r.who, r.app), "gorur"); assert.equal(requests().length, k - 1); back(); assert.equal(levelOf(r.who, r.app), "yok"); assert.equal(requests().length, k)
  const no = reject(r.id); assert.equal(requests().length, k - 1); assert.equal(levelOf(r.who, r.app), "yok"); no(); assert.equal(requests().length, k)
})
ok("kapıdan gelen gerçek talep panele düşer, onay eski düzeyi geri verir", () => {
  const was = levelOf("k1", "trade"), off = setLevel("k1", "trade", "yok"); Y.setYonetim((d) => ({ ...d, requests: [...d.requests, { id: "t1", who: "k1", app: "trade", at: Date.now() }] }))
  const r = requests().find((x) => x.id === "t1"); assert.ok(r?.real); assert.equal(requests()[0].id, "t1"); const back = approve("t1"); assert.equal(led().access.k1.trade, was); assert.equal(led().requests.length, 0); back(); off()
  Y.setYonetim((d) => ({ ...d, requests: [] }))
  Y.setYonetim((d) => ({ ...d, requests: [{ id: "t2", who: "k31", app: "trade", at: Date.now() }] })); assert.equal(requests().find((x) => x.id === "t2").want, "gorur"); Y.setYonetim((d) => ({ ...d, requests: [] }))
})
ok("bakım: defterde kapanır, yetkiler durur", () => { const w = levelOf("k4", "sign"), back = setClosed("sign", "Akşam açılır"); assert.equal(led().closed.sign.note, "Akşam açılır"); assert.ok(closedOf("sign")); assert.equal(levelOf("k4", "sign"), w); back(); assert.equal(closedOf("sign"), null); assert.equal(setClosed("tyro", "Kapat"), null); assert.equal(closedOf("tyro"), null) })
ok("pasif kişi hiçbir yere giremez, dönünce eskisi gibi", () => { const was = { ...userOf("k5").levels }, back = setOff(["k5"], true); assert.ok(userOf("k5").off); back(); assert.deepEqual(userOf("k5").levels, was) })
ok("davet: kişi birimin rolüyle başlar, geri alınınca yok olur", () => { const { id, undo: back } = invite({ name: "Deneme Kişi", mail: "deneme.kisi@tyrotech.example", title: "", dept: "Finans", bossId: "k10", roleId: null }); assert.equal(userOf(id).roleId, S.deptRole("Finans")); assert.ok(requests && userOf(id).invited); back(); assert.ok(!userOf(id)) })
ok("taşıma: döngü kurulamaz, sayılar tutar", () => {
  const boss = users().find((u) => reports(u.id).length && u.bossId), kid = reports(boss.id)[0]; assert.equal(canMove(boss.id, kid.id), false); assert.equal(canMove(boss.id, boss.id), false)
  const to = users().find((u) => canMove(kid.id, u.id)), k = reports(to.id).length, back = moveTo([kid.id], to.id); assert.equal(reports(to.id).length, k + 1); assert.equal(teamSize(users().find((u) => u.bossId === null).id), users().length - 1); back(); assert.equal(userOf(kid.id).bossId, boss.id)
})
ok("hata: sorumlu verince bakılıyor, çözülünce açıklardan düşer", () => {
  const e = openErrors().find((x) => !x.owner), k = openErrors().length, a = assign(e, "k25"); assert.equal(S.errorOf(e.id).state, "bakiliyor"); const b = setError(S.errorOf(e.id), "cozuldu"); assert.equal(openErrors().length, k - 1); b(); a(); assert.equal(S.errorOf(e.id).owner, null)
})
ok("ayarlar: değer, varsayılan ve defter", () => { const a = setSetting("sure", 4); assert.equal(setting("sure"), 4); a(); assert.equal(setting("sure"), 8); const t = setTips(false); assert.equal(led().tyro.oneri, false); t(); assert.ok(tips()); const d = setDomains(["tyrotech.example"]); assert.equal(domains().length, 1); d(); assert.equal(domains().length, 2) })
ok("⌘Z sırayla geri alır", () => { const w = levelOf("k4", "stock"), f = setting("sure"); setLevels([{ id: "k4", app: "stock", to: w === "gorur" ? "duzenler" : "gorur" }]); setSetting("sure", 12); undo(); assert.equal(setting("sure"), f); undo(); assert.equal(levelOf("k4", "stock"), w) })
ok("öneriler gerçek: boşta duran, uzun süredir girmeyen", () => {
  const un = I.unused(); for (const u of un.list) { assert.notEqual(u.levels[un.app], "yok"); assert.ok((NOW - S.useOf(u.id, un.app)) / 864e5 > I.IDLE_DAYS) }
  for (const u of I.idle()) assert.ok(sessionsOf(u.id).length === 0 || NOW - sessionsOf(u.id)[0].at > 29 * 864e5)
})
ok("Sor: sorular cevaplanır, cevap 14 sözcüğü geçmez", () => {
  const trade = A.answer("Trade'e kim erişiyor?"); assert.ok(trade.text.includes(String(users().filter((u) => !u.off && u.levels.trade !== "yok").length)), trade.text)
  const dun = A.answer("dün kaç kişi girdi?"); assert.ok(dun.text.includes(String(daily().at(-2).who.size)), dun.text)
  for (const q of ["açık hatalar", "şu an kim içeride?", "bekleyen talepler", "şüpheli girişler", "bir aydır girmeyenler", "en çok kullanılan uygulama", "Trade'i kim yönetiyor?", "Zeynep Acar", "Zeynep Trade'i açabiliyor mu", "Tolga'ya kim bağlı", "Trade'de hata var mı", "bugün kaç oturum"]) { const a = A.answer(q); assert.ok(a?.text, q); assert.ok(a.text.split(/\s+/).length <= 14, a.text) }
  assert.equal(A.answer("hava nasıl"), null)
})
ok("geçmiş: deneme bitince başlangıçtaki yetkiler duruyor", () => { assert.equal(Object.values(store.get().role).length, 0); assert.equal(store.get().people.length, 0) })
console.log(`\n${n} kural tamam · ${users().length} kişi, ${sessions().length} oturum, ${errors().length} hata · ${app("trade").name}`)
process.exit(0)
