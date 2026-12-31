import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { fN, pct, shortTon } from '../lib/format';
import { DENSITY, dmy, growth, held, presets } from '../lib/status';
import { useStatus } from '../lib/statusStore';
import { hasWords, words } from '../lib/text';
import { Icon } from './Icons';
import { LoadBar, LoadStage } from './LoadStage';
import { Btn, Check, Combo, Empty, Info, SearchField, Seg, Switch } from './ui';

// STOK DURUMU PARÇALARI: sorgu çubuğu, filtre şeridi, değişim gösterimi. Üç ekran da bunları kullanır.

/** Renk ölçeğinin açıklaması, azdan çoğa */
export const ScaleLegend = ({ scale = DENSITY, label = 'Renk: toplam stoktaki pay' }) => <ul className="sx-legend st-legend" aria-label={label}>{[...scale].reverse().map((d) => <li key={d.c}><i style={{ background: d.c }} />{d.l}</li>)}</ul>;

export const signed = (v, f = shortTon) => (Math.abs(v) < 0.5 ? '0' : `${v > 0 ? '+' : '−'}${f(Math.abs(v))}`);
/** "1,2 Bin t" için eksi değer güvenli yazım */
export const ton = (v, f = shortTon) => (v < 0 ? `−${f(-v)}` : f(v));
/** `tone`: artış yeşil, azalış kırmızı (Tarih Karşılaştırma) */
export const Growth = ({ o, tone }) => { const g = growth(o.q, o.q0), way = g == null ? (o.q > 0 && !o.q0 ? 'up' : undefined) : g >= 0.05 ? 'up' : g <= -0.05 ? 'dn' : undefined; return <span className="sx-delta" data-way={tone ? way : undefined}>{g == null ? (o.q > 0 && !o.q0 ? 'yeni' : '—') : <>{Math.abs(g) >= 0.05 && <Icon name={g > 0 ? 'up' : 'dn'} size={13} w={2} />}{g > 999 ? '%999+' : pct(Math.abs(g))}</>}</span>; };
/** Ortadan iki yana açılan değişim çubuğu */
export const ShiftBar = ({ d, max }) => <span className="st-shift" aria-hidden="true"><i data-dir={d < 0 ? 'dn' : 'up'} style={{ width: `${max ? Math.max(d ? 1 : 0, (Math.abs(d) / max) * 50) : 0}%` }} /></span>;

function useOutside(open, close) {
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => { if (!box.current?.contains(e.target)) close(); }, key = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); box.current?.querySelector('button')?.focus(); } };
    document.addEventListener('pointerdown', down, true); document.addEventListener('keydown', key);
    return () => { document.removeEventListener('pointerdown', down, true); document.removeEventListener('keydown', key); };
  }, [open]);
  return box;
}

const TABS = ['Türkiye', 'International', 'Organic', 'Countries'], rank = (t) => { const i = TABS.indexOf(t); return i < 0 ? TABS.length : i; };
/** Şirket seçimi: ERP'nin kendi gruplarıyla; grup başlığı gruptakilerin hepsini seçer */
function Companies() {
  const { query, setQuery, dir, loadCompanies } = useStatus(), [open, setOpen] = useState(false), [q, setQ] = useState(''), box = useOutside(open, () => setOpen(false)), id = useId();
  useEffect(() => { if (open && !dir.list.length && !dir.loading && !dir.error) loadCompanies(); }, [open]);
  const sel = new Set(query.companies), set = (list) => setQuery((s) => ({ ...s, companies: list }));
  const groups = useMemo(() => { const w = words(q), m = new Map(); dir.list.filter((c) => hasWords(`${c.id} ${c.name} ${c.group} ${c.tab}`, w)).forEach((c) => { const k = `${c.tab} · ${c.group}`; if (!m.has(k)) m.set(k, []); m.get(k).push(c); }); return [...m.entries()].sort((a, b) => rank(a[1][0].tab) - rank(b[1][0].tab) || a[0].localeCompare(b[0], 'tr')); }, [dir.list, q]);
  const flip = (ids, on) => set(on ? [...new Set([...query.companies, ...ids])] : query.companies.filter((x) => !ids.includes(x)));
  const text = query.companies.length ? query.companies.slice(0, 3).join(', ') + (query.companies.length > 3 ? ` +${query.companies.length - 3}` : '') : 'Şirket seçin';
  return (
    <div className="st-co" ref={box}>
      <span className="st-lab" id={id}>Şirket</span>
      <button type="button" className="tc-field st-co-btn" aria-haspopup="dialog" aria-expanded={open} aria-labelledby={`${id} ${id}-v`} onClick={() => setOpen(!open)}><Icon name="building" size={15} /><b id={`${id}-v`}>{text}</b><Icon name="down" size={15} /></button>
      {open && (
        <div className="st-pop" role="dialog" aria-label="Şirket seçimi">
          <header><SearchField value={q} onChange={setQ} placeholder="Şirket ara" /><Btn size="sm" disabled={!query.companies.length} onClick={() => set([])}>Temizle</Btn></header>
          <div className="st-pop-list">
            {dir.loading && <p className="st-pop-note" role="status">Şirketler yükleniyor…</p>}
            {dir.error && <p className="st-pop-note" role="alert">{dir.error.message}<br /><Btn size="sm" icon="refresh" onClick={loadCompanies}>Yeniden dene</Btn></p>}
            {groups.map(([g, list]) => { const ids = list.map((c) => c.id), on = ids.every((x) => sel.has(x)); return <section key={g}><Check checked={on} onChange={(v) => flip(ids, v)}><b>{g}</b></Check><div>{list.map((c) => <Check key={c.id} checked={sel.has(c.id)} onChange={(v) => flip([c.id], v)}><em>{c.id}</em><small title={c.name}>{c.name}</small></Check>)}</div></section>; })}
            {!dir.loading && !dir.error && dir.list.length > 0 && !groups.length && <p className="st-pop-note">Eşleşen şirket yok</p>}
          </div>
          <footer><small>{fN(query.companies.length)} şirket seçili</small><Btn size="sm" variant="primary" onClick={() => setOpen(false)}>Tamam</Btn></footer>
        </div>
      )}
    </div>
  );
}

const DateField = ({ label, value, max, onChange }) => <label className="st-date"><span className="st-lab">{label}</span><span className="tc-field"><input type="date" value={value} min="2015-01-01" max={max} onChange={(e) => e.target.value && onChange(e.target.value)} /></span></label>;
const before = (s, n = 1) => { const d = new Date(`${s}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };

/** Sorgu çubuğu: tarih, karşılaştırma, şirket ve hesap türü tek yerde. `compare` kapalıysa karşılaştırma alanları gösterilmez */
export function QueryBar({ compare = true }) {
  const { query, setQuery, today, run, calculate, dirtyWith, retry } = useStatus(), dirty = dirtyWith(compare), quick = presets(query.date);
  const setDate = (date) => date <= today && setQuery((s) => { const at = presets(s.date).findIndex((p) => p[1] === s.compare); return { ...s, date, compare: at >= 0 ? (presets(date)[at] || presets(date)[0])[1] : s.compare < date ? s.compare : presets(date)[0][1] }; });
  const states = Object.entries(run?.state || {}), done = states.filter(([, s]) => s === 'ok' || s === 'fail').length, failed = states.filter(([c, s]) => s === 'fail' && run.errors[c]?.kind !== 'forbidden');   // yetki yoksa ekranın kendisi söyler
  return (
    <section className="cd-card st-query" aria-label="Rapor sorgusu">
      <div className="st-fields">
        <DateField label="Rapor tarihi" value={query.date} max={today} onChange={setDate} />
        {compare && <><DateField label="Karşılaştırma tarihi" value={query.compare} max={before(query.date)} onChange={(v) => v < query.date && setQuery((s) => ({ ...s, compare: v }))} />
        <label className="st-date"><span className="st-lab">Hazır karşılaştırma</span><span className="tc-field tc-select"><select value={quick.find((p) => p[1] === query.compare)?.[1] || ''} onChange={(e) => e.target.value && setQuery((s) => ({ ...s, compare: e.target.value }))}><option value="" disabled>Seçilen gün</option>{quick.map(([l, v]) => <option key={v} value={v}>{l}</option>)}</select><Icon name="down" size={15} /></span></label></>}
        <Companies />
        <div><span className="st-lab">Tarih türü<Info>Fiili tarih, malın depoya girip çıktığı gündür. Mali tarih, hareketin deftere işlendiği gündür.</Info></span><Seg label="Tarih türü" value={query.mali} onChange={(mali) => setQuery((s) => ({ ...s, mali }))} options={[[false, 'Fiili'], [true, 'Mali']]} /></div>
        <div className="st-idari"><Check checked={query.idari} onChange={(idari) => setQuery((s) => ({ ...s, idari }))}>İdari stok</Check><Info>8 ile başlayan maddeler: sarf malzemesi, yedek parça ve ambalaj.</Info></div>
        <Btn variant="primary" icon="refresh" disabled={run?.busy || !query.companies.length} data-busy={run?.busy ? '' : undefined} onClick={() => calculate()}>{run?.busy ? `Hesaplanıyor ${done}/${states.length}` : 'Hesapla'}</Btn>
      </div>
      {dirty && !run.busy && <p className="st-note"><Icon name="info" size={15} /><span>Seçim değişti. Ekrandaki rakamlar önceki seçime ait; yenisi için Hesapla'ya basın.</span></p>}
      {failed.length > 0 && !run.busy && <p className="st-note" data-tone="warn" role="alert"><Icon name="alert" size={15} /><span><b>{failed.map(([c]) => c).join(', ')}</b> toplamlara girmedi: {[...new Set(failed.map(([c]) => run.errors[c]?.message))].join(' ')}</span><Btn size="sm" onClick={retry}>Yeniden dene</Btn></p>}
    </section>
  );
}

/** Filtre şeridi: arama, kutular ve etkin filtreler. Sonuç üzerinde anında çalışır, ERP'ye gitmez */
export function ViewBar({ children, all, rows }) {
  const { view, setView, setField, chips, clear, options } = useStatus(), [open, setOpen] = useState(false);
  const n = chips.length, has = { dep: all.some((r) => r.dep), seed: all.some((r) => r.seed) };
  return (
    <div className="st-view">
      <div className="st-view-row">
        <SearchField value={view.q} onChange={(q) => setView((s) => ({ ...s, q }))} placeholder="Ürün, parti, depo, proje, satıcı ara" />
        <Btn icon="filter" active={n > 0} aria-expanded={open} onClick={() => setOpen(!open)}>Filtre{n > 0 && <em className="tc-num">{n}</em>}</Btn>
        {chips.map((c) => <button key={c.k} type="button" className="st-chip" onClick={c.off} aria-label={`${c.label} ${c.value} filtresini kaldır`}><span>{c.label}</span>{c.value && <b>{c.value}</b>}<Icon name="close" size={13} /></button>)}
        {(n > 0 || view.q) && <button type="button" className="tc-link" onClick={clear}>Temizle</button>}
        <span className="st-count" role="status">{fN(rows.length)}{rows.length !== all.length && ` / ${fN(all.length)}`} satır</span>
        {children}
      </div>
      {open && (
        <div className="cd-card st-filters">
          {[['co', 'Şirket'], ['l3', 'Seviye 3'], ['l4', 'Seviye 4'], ['l5', 'Seviye 5'], ['name', 'Ürün'], ['country', 'Ülke'], ['city', 'Şehir'], ['siteName', 'Tesis'], ['depotName', 'Depo'], ['traderName', 'Trader'], ['mainName', 'Ana trader'], ['vendName', 'Satıcı'], ['proj', 'Proje'], ['color', 'Menşe']].map(([k, l]) => <Combo key={k} label={l} value={view.f[k] || ''} options={options[k] || []} onChange={(v) => setField(k, v)} />)}
          <Switch checked={view.dep} onChange={(dep) => setView((s) => ({ ...s, dep }))} hint={has.dep ? 'Bize ait olmayan mal' : 'Bu raporda emanet yok'}>Emanet stok</Switch>
          <Switch checked={view.seed} onChange={(seed) => setView((s) => ({ ...s, seed }))} hint={has.seed ? 'T ile başlayan maddeler' : 'Bu raporda tohum yok'}>Tohum stokları</Switch>
        </div>
      )}
    </div>
  );
}

const TIPS = ['Haritada bir şehre basınca bütün pano o şehre iner.', 'Şirket eklediğinizde yalnız yeni şirket okunur.', 'Tarih Karşılaştırma\'da artış yeşil, azalış kırmızıdır.', 'Stok Durum Raporu\'nu Excel olarak indirebilirsiniz.', 'Bir seçime ikinci kez basınca filtre kalkar.'];
/** Ekranın çerçevesi: sorgu çubuğu + filtre + sonuç yoksa durumu. `compare` kapalıysa yalnız rapor gününde stoğu olan satırlar sayılır */
export function StatusFrame({ children, compare = true }) {
  const { run, jobs, hideStage, all: every, rows: shown, view, vendors, clear, calculate, retry, query, enabled } = useStatus();
  useEffect(() => { if (!run) calculate(); }, []);
  const all = useMemo(() => (compare ? every : every.filter(held)), [every, compare]), rows = useMemo(() => (compare ? shown : shown.filter(held)), [shown, compare]);
  const body = () => {
    if (!enabled && import.meta.env.PROD) return <Empty icon="user" title="Giriş gerekir">Stok Durumu ERP'den okunur; Microsoft hesabıyla girince çalışır.</Empty>;
    if (!run) return <Empty icon="layers" title="Rapor için Hesapla'ya basın">Stok, {dmy(query.date)} günü için ERP'den o anda okunur{compare && ` ve ${dmy(query.compare)} ile karşılaştırılır`}. Bir şirket yaklaşık 10 saniye sürer.<span className="sx-empty-acts"><Btn variant="primary" icon="refresh" disabled={!query.companies.length} onClick={() => calculate()}>Hesapla</Btn></span></Empty>;
    // Bütün şirketler okunana kadar yarım toplam gösterilmez; kullanıcı isterse gelenlere bakar
    if (run.stage && (run.busy || all.length)) return <LoadStage title={`${dmy(run.query.date)} stoğu ERP'den okunuyor`} jobs={jobs} done={!run.busy} onEnd={hideStage} tips={TIPS} unit="şirket" action={all.length ? { label: 'Gelenleri göster', onClick: hideStage } : null} />;
    if (!all.length) {
      if (run.busy) return <LoadBar jobs={jobs} />;
      const e = Object.values(run.errors)[0];
      if (e) return <Empty icon="alert" title={e.kind === 'forbidden' ? 'Yetkiniz yok' : 'Rapor alınamadı'}>{e.message}{e.kind !== 'forbidden' && <span className="sx-empty-acts"><Btn icon="refresh" onClick={retry}>Yeniden dene</Btn></span>}</Empty>;
      return <Empty icon="package" title="Stok yok">Seçilen şirketlerde {compare ? 'bu iki tarihte' : 'bu tarihte'} stok bulunmuyor.</Empty>;
    }
    return <>{run.busy && <LoadBar jobs={jobs} />}<ViewBar all={all} rows={rows} />{rows.length ? children : view.f.vendName && vendors === 'wait' ? <Empty icon="clock" title="Satıcı bilgisi okunuyor">Satıcı filtresi birkaç saniye içinde uygulanacak.</Empty> : <Empty icon="filter" title="Bu seçimle eşleşen stok yok">Aramayı ya da filtreyi gevşetin.<span className="sx-empty-acts"><Btn onClick={clear}>Seçimleri temizle</Btn></span></Empty>}</>;
  };
  return <><QueryBar compare={compare} />{body()}</>;
}
