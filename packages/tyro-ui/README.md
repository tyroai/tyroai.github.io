# @tyro/ui: kullanım

Tasarım kuralları [TASARIM.md](TASARIM.md)'de; önce onu oku. Canlı örnek: `npx vite -c packages/tyro-ui/vitrin/vite.config.mjs` (5300), kodu `vitrin/main.jsx`.

```jsx
import "@tyro/ui/index.css"
import { Shell, Stage, Hero, Num, Dock, Segmented, Lens, mount, useRoute } from "@tyro/ui"
import { ME, PEOPLE, person, CITIES, PRODUCTS, COMPANIES, holiday, MOVING } from "@tyro/world"
import Home01Icon from "@hugeicons/core-free-icons/Home01Icon"   // her zaman alt yoldan

mount("forecast", <App />)      // <html data-ty-app data-ty-theme> + React kökü
```

`index.html` içinde `<html lang="tr" data-ty-app="forecast" data-ty-theme="light">` ve `<meta charset="UTF-8" />` olmalı (geçiş betiği charset'in ardına girer).

## Kabuk

| | |
|---|---|
| `Shell` | `app` (forecast·sign·project·franchise·trade·stock), `me={ME}`, `nav=[{id,label,icon,count,lit,group,bar}]` (`bar`: telefonda alt çubukta, en çok 4), `page`, `onGo(id)`, `crumbs=[{label,go}]`, `actions` (üst şerit, yalnız masaüstü), `menu=[{label,icon,run}]` (kişi menüsü), `tyro=[içgörü]`, `tour=[adım]`, `ask={{items,answer,chips}}`, `fit` (sayfa kaymaz, çocuk tam boy) |
| `useRoute(home)` | `{ page, parts, query, go(path, query, {replace}) }`: adres `#/bayiler/b-12?ay=3`. Her ekran ve mercek adresten açılabilmeli |
| Kısayollar | ⌘K sor · ⌘B kenar · T TYRO · Esc kapat |

**İçgörü / tur adımı** `{ id, page, before(), at, text, action: { label, run, done, undo } }` (`page` o anki sayfadan farklıysa kabuk oraya gider; `done: false` bildirimi susturur, `end: true` eylemden sonra ışığı kapatır)
- `at`: `data-light="ad"` verilmiş öğe (ya da ad dizisi), ekran dikdörtgeni döndüren işlev; tuvalde çizilen yer için `useEffect(() => lightTarget("nisan", () => ({left,top,width,height})), [])`.
- `text` en çok 12 sözcük. `action.run()` geri alma işlevi döndürürse bildirimde "Geri al" çıkar.
- Elle: `const { light } = useLight(); light([{ at, text }])`.

**Sor** `ask.answer(q, sade)` → `{ visual, text (≤14 sözcük), light: [adım], actions: [{label, run}] }` ya da `null`. `sade`: küçük harf, Türkçe harfsiz.
`ask.items` öğesi `{ id, group, label, hint, icon, words, deep, run }`; `deep: true` yalnız arayınca görünür.

## Sahne ve yüzey

- `Stage height="62vh"` + içinde `canvas` ya da `svg.ty-draw`; `Hero sub={…}` sol üstte kahraman rakam; `Dock` altta cam hap (`flow`: sahnesiz sayfada içeriğe yapışır).
- `Lens open id title sub mark actions foot onClose`: nereye yazılırsa yazılsın sağdan açılır, telefonda alttan.
- `Thing as="button" aria-pressed`: elle tutulur nesne (ışık imleci izler). `Shelf`: yatay raf. `Empty action={…}`: uyuyan küre.
- `Ledger columns rows picked onPick find group sortBy foot`: defter. Sütun `{ key, title, get, render, right, width, total(rows), tip, sort:false }`.
- `.ty-page` sahne altındaki içerik boşluğu; `.ty-row` yatay dizilim (`data-wrap`), `.ty-gap` iter, `.ty-hr` ince çizgi.

## Denetimler

`Button kind="ink|soft|ghost|light|danger" size="sm|lg" icon tip tipKey` (sayfada bir `ink`; `light` yalnız TYRO'nun önerisi) · `Segmented options value onChange` ·
`Slider value min max step mark origin onChange onCommit format label` · `Switch on onChange label` · `Select options value onChange all multiple` ·
`Menu items` (çocuk: düğme) · `Pop anchor open onClose pad` · `Field label` + `Input`/`Area` · `Find value onChange` · `Chip on onClick` · `Tag tone="good|warn|bad|light|off"` ·
`Face name photo size` · `Faces people max` · `Meter v max tone` · `Legend items off onToggle` · `Why rows source`: rakama basınca nasıl oluştuğu.

İpucu: herhangi bir öğeye (SVG dahil) `data-tip="…"`, kısayol için `data-tip-k`. Zengin kutu: `showTip(x, y, tipBox("12 Oca", [["Satış","₺4,2 Mn","var(--ty-c1)"]]))`, `hideTip()`.
`toast("Devredildi", { undo })`.

## Rakam ve biçim

`<Num v kind="num|pct|money" cur unit digits full sign still className="ty-big|ty-mid" />`, `<Delta v good={false} />` (good: artış iyi mi). `still`: sürüklerken dönmeden değişir.
`num, pct, signedPct, compact, money, moneyFull, day, dayLong, month, monthYear, weekday, rel, daysBetween, addDays, addMonths, weekStart, today, iso, parseIso, fold, slug, initials, clamp, sum, groupBy`. İngilizce uygulama: `setLocale("en")`.

## Çizim

`linear, time, band, ticks, nice, curve, polyline, area, arc, nearest` · `Lit id` (gölge `-soft`, ışıma `-glow`, demet `-beam`, silindir `-bar`) · `NowOrb x y r` (şimdi) · `Spark data ahead tip` · `Bars data onPick format` · `Ring v` · `Stack parts` · `Orb size mood look shadow`.
Renk: `var(--ty-ink)`, `--ty-ink-2/3/4`, `--ty-line`, `--ty-light` (uygulama), `--ty-light-hi` (ışıma), `--ty-light-ink` (yazı), `--ty-c1…c5` (kategori, sıra sabit), `--ty-good/warn/bad`. Tuvalde: `getComputedStyle(el).getPropertyValue("--ty-light")`; tema değişince yeniden oku (`useTheme()`).
Gölge: `--ty-sh-1/2/3`, oyuk `--ty-sh-well`, mürekkep `--ty-sh-ink`. Köşe: `--ty-r-1…4`. Hareket: `--ty-ease`, `--ty-spring`.

## Durum ve veri

- `createStore(ilk, { key })`: `get, set, commit(yama, "etiket") → yalnız o eylemi geri alan işlev, undo, redo, use(seç)`. Depo anahtarı `tyro<uygulama>.<ad>.v1`.
- `rng("anahtar")`: tohumlu rastgele (`r()`, `.int(a,b)`, `.between`, `.pick`, `.chance`, `.gauss`, `.weighted`, `.shuffle`). Veri her açılışta aynı, tarihler bugüne göre.
- `downloadXlsx(ad, [{name, columns, rows}])`, `downloadCsv`, `downloadText`, `nodeToPng(el, ad)`, `svgToPng(svg, w, h, ad)` (yazı tipi ve adresli görseller içine gömülür).
- `useSize, useFrame, useReveal, useSpring, useKeys, usePhone, useCalm, useTheme, useOutside`.
