import { createContext, useCallback, useContext, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { MSAL_ENABLED } from '../dataverseService';
import { notify } from './notify';
import { learnPace, paceOf } from './progress';
import { shortTon } from './format';
import { FIELDS, VIEW_INIT, applyView, expand, iso, presets, summary, trendOf, withFirst, withPrices, withVendors } from './status';
import { callStatus } from './statusApi';
import { DEFAULT_COMPANIES, comparisonDay } from '../demoStatusData';
import { hasWords, words } from './text';

// STOK DURUMU DURUMU: üç ekran tek sorguyu ve tek filtreyi paylaşır. ERP yalnız "Hesapla"ya basınca okunur, arka planda yenilenmez.
const Ctx = createContext(null);
export const useStatus = () => useContext(Ctx);
const KEY = 'tyrostock.status.v1', AT_ONCE = 3, REUSE_MS = 5 * 60_000;
const saved = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const sameQuery = (a, b) => a.date === b.date && a.compare === b.compare && a.mali === b.mali && a.idari === b.idari && [...a.companies].sort().join() === [...b.companies].sort().join();

const paceKey = (company, q) => `${company}|${q.mali ? 'mali' : 'fiili'}`;
/** Okunan şirketler, yükleme ekranının işleri olarak */
const jobsOf = (run) => (run?.asked || []).map((c) => ({ key: c, label: c, state: run.state[c], at: run.since?.[c], want: paceOf(paceKey(c, run.query), run.query.mali ? 9000 : 6000), note: run.tons?.[c] }));

/** Rapor ekrana geldikten sonra ayrı ayrı okunup satırlara eklenen bilgiler: işlem, gönderilen satır, ekleme */
const EXTRAS = {
  vend: { op: 'satici', row: (r) => [r.item, r.dim, r.batch], join: withVendors },
  price: { op: 'fiyat', row: (r) => [r.item, r.dim, r.batch, r.stock], join: withPrices },
  first: { op: 'zincir', row: (r) => [r.item, r.dim, r.batch, r.stock], join: withFirst },
};
const KINDS = Object.keys(EXTRAS), PRICES = ['price', 'first'], each = (f) => Object.fromEntries(KINDS.map((k) => [k, f(k)]));
const stateOf = (o) => { const v = Object.values(o || {}); return v.includes('wait') ? 'wait' : v.includes('fail') ? 'fail' : 'ok'; };

/** Aynı anda en çok `n` iş: ERP'ye bütün şirketler birden yüklenmez */
async function pool(list, n, job) { const q = [...list]; await Promise.all(Array.from({ length: Math.min(n, q.length) }, async () => { while (q.length) await job(q.shift()); })); }

export function StatusProvider({ children }) {
  const today = iso(new Date());
  const [query, setQuery] = useState(() => { const s = saved(); return { date: today, compare: comparisonDay(today, presets(today)), companies: Array.isArray(s.companies) && s.companies.length ? s.companies : DEFAULT_COMPANIES, mali: s.mali === true, idari: false }; });
  const [dir, setDir] = useState({ list: [], loading: false, error: null });
  const [run, setRun] = useState(null);   // { query, state: {şirket: wait|busy|ok|fail}, errors, reps, extra: {vend|price|first: {şirket: wait|ok|fail}}, trends, trendFail, at }; at: en eski okuma
  const [view, setView] = useState(VIEW_INIT);
  const ctl = useRef(null);

  const loadCompanies = useCallback(async () => {
    setDir((d) => ({ ...d, loading: true, error: null }));
    try { const r = await callStatus('sirketler'); setDir({ list: r.companies, loading: false, error: null }); } catch (error) { setDir({ list: [], loading: false, error }); }
  }, []);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ companies: query.companies, mali: query.mali })); } catch { /* depolama kapalı */ } }, [query.companies, query.mali]);
  useEffect(() => () => ctl.current?.abort(), []);

  /** Raporun bir ek bilgisini okur. Üçü birbirini beklemez; cevap, o an ekrandaki satırların üstüne yazılır (satır sırası değişmez) */
  const readExtra = useCallback(async (kind, rep, signal, patch) => {
    const { company, date } = rep, { op, row, join } = EXTRAS[kind];
    const put = (state, got) => patch((r) => { const now = r.reps[company]; return now?.readAt === rep.readAt ? { ...r, extra: { ...r.extra, [kind]: { ...r.extra[kind], [company]: state } }, reps: got ? { ...r.reps, [company]: { ...now, list: join(now.list, got) } } : r.reps } : r; });
    if (!rep.list.length) return put('ok');
    put('wait');
    try { return put('ok', await callStatus(op, { company, date, rows: rep.list.map(row) }, { signal })); } catch { return signal.aborted ? undefined : put('fail'); }
  }, []);

  const calculate = useCallback(async (only) => {
    ctl.current?.abort();
    const ac = new AbortController(); ctl.current = ac;
    // Yalnız şirket seçimi değiştiyse son beş dakikada okunan şirketler elde tutulur; seçim aynıyken Hesapla hepsini yeniden okur
    const q = only ? run.query : { ...query }, grown = !only && run && !sameQuery(run.query, q) && sameQuery({ ...run.query, companies: [] }, { ...q, companies: [] });
    const kept = grown ? q.companies.filter((c) => run.state[c] === 'ok' && Date.now() - run.reps[c].readAt < REUSE_MS) : [], list = only || q.companies.filter((c) => !kept.includes(c)), pick = (o) => Object.fromEntries(kept.filter((c) => o[c]).map((c) => [c, o[c]]));
    const noTrend = only || q.companies.filter((c) => !kept.includes(c) || !run.trends[c]), patch = (f) => { if (ctl.current === ac) setRun((r) => f(r)); };
    if (!only) setView((v) => ({ ...v, f: v.f.co && !q.companies.includes(v.f.co) ? { ...v.f, co: undefined } : v.f }));
    const mark = Object.fromEntries(list.map((c) => [c, 'wait']));
    setRun((r) => (only ? { ...r, state: { ...r.state, ...mark }, asked: list, busy: true, stage: !Object.keys(r.reps).length } : { query: q, state: { ...Object.fromEntries(kept.map((c) => [c, 'ok'])), ...mark }, errors: {}, reps: grown ? pick(r.reps) : {}, extra: each((k) => (grown ? pick(r.extra[k]) : {})), trends: grown ? pick(r.trends) : {}, trendFail: [], asked: list, since: {}, tons: {}, busy: list.length > 0, stage: list.length > 0 && !kept.length, at: null }));
    const args = { date: q.date, mali: q.mali, idari: q.idari };
    let left = list.length;
    const finish = () => patch((r) => { const read = Object.values(r.reps).map((x) => x.readAt); return { ...r, busy: false, at: read.length ? new Date(Math.min(...read)) : null }; });
    if (!left) finish();
    const got = {};
    const report = async (company) => {
      if (ac.signal.aborted) return;
      const at = Date.now();
      patch((r) => ({ ...r, state: { ...r.state, [company]: 'busy' }, since: { ...r.since, [company]: at } }));
      try {
        const rep = await callStatus('rapor', { ...args, compare: q.compare, company }, { signal: ac.signal }), rows = expand(rep), readAt = Date.now(), sum = summary(rows).q;
        learnPace(paceKey(company, q), Date.now() - at);
        const done = { ...rep, list: rows, readAt }; got[company] = done;   // durum güncellemesinin dışında: React onu sonraya bırakabilir, satıcı isteği ise hemen buna bakar
        patch((r) => ({ ...r, state: { ...r.state, [company]: 'ok' }, tons: { ...r.tons, [company]: rows.length ? `${sum < 0 ? '−' : ''}${shortTon(Math.abs(sum))}` : 'stok yok' }, reps: { ...r.reps, [company]: done }, extra: each((k) => ({ ...r.extra[k], [company]: 'wait' })) }));
      } catch (e) { if (!ac.signal.aborted) patch((r) => ({ ...r, state: { ...r.state, [company]: 'fail' }, errors: { ...r.errors, [company]: e } })); }
      if (--left === 0) finish();
    };
    const course = async (company) => {
      if (ac.signal.aborted) return;
      try { const s = await callStatus('seyir', { ...args, company }, { signal: ac.signal }); patch((r) => ({ ...r, trends: { ...r.trends, [company]: s }, trendFail: r.trendFail.filter((c) => c !== company) })); } catch { if (!ac.signal.aborted) patch((r) => ({ ...r, trendFail: [...new Set([...r.trendFail, company])] })); }
    };
    // Raporu gelen şirketin ek bilgileri okunur; elde tutulan şirketinki daha önce okunamadıysa yeniden denenir
    const more = (kind) => async (company) => { const rep = list.includes(company) ? await reading[company] : run.reps[company]; if (rep && !ac.signal.aborted) await readExtra(kind, rep, ac.signal, patch); };
    const reading = {}, held = only ? Object.keys(run.reps).filter((c) => !list.includes(c)) : kept, extras = (kind) => [...list, ...held.filter((c) => run.extra[kind][c] !== 'ok')].map((c) => [more(kind), c]);
    // Tek sıra, önce raporlar: ek bilgiler ve seyir ancak bütün raporlar yola çıkınca boşalan yeri kullanır; en uzun süren zincir en sondadır
    await pool([...list.map((c) => [(x) => (reading[x] = report(x).then(() => got[x])), c]), ...extras('vend'), ...noTrend.map((c) => [course, c]), ...extras('price'), ...extras('first')], AT_ONCE, ([job, c]) => job(c));
  }, [query, run, readExtra]);

  const search = useDeferredValue(view.q);
  const all = useMemo(() => Object.values(run?.reps || {}).flatMap((r) => r.list), [run?.reps]);
  const find = useMemo(() => { const w = words(search); return w.length ? (r) => hasWords(`${r.item} ${r.name} ${r.batch} ${r.siteName} ${r.depot} ${r.depotName} ${r.proj} ${r.traderName} ${r.vend} ${r.vendName} ${r.co} ${r.ship} ${r.l3} ${r.l4} ${r.l5}`, w) : null; }, [search]);
  const rows = useMemo(() => applyView(all, view, find), [all, view.f, view.dep, view.seed, find]);
  const trendFind = useMemo(() => { const w = words(search); return w.length ? (r) => hasWords(`${r.item} ${r.name} ${r.co} ${r.l3} ${r.l4} ${r.l5}`, w) : null; }, [search]);
  const trend = useMemo(() => { const reps = Object.values(run?.trends || {}); return !run?.busy && reps.length && reps.length === Object.values(run.state).filter((s) => s === 'ok').length ? trendOf(reps, view, trendFind) : null; }, [run?.trends, run?.state, run?.busy, view.f, view.dep, view.seed, trendFind]);

  const jobs = useMemo(() => jobsOf(run), [run?.asked, run?.state, run?.since, run?.tons]), hideStage = useCallback(() => setRun((r) => (r ? { ...r, stage: false } : r)), []);
  /** Aynı değere ikinci basış filtreyi kaldırır */
  const toggle = useCallback((k, v) => setView((s) => ({ ...s, f: { ...s.f, [k]: s.f[k] === v ? undefined : v } })), []);
  const setField = useCallback((k, v) => setView((s) => ({ ...s, f: { ...s.f, [k]: v || undefined } })), []);
  const clear = useCallback(() => setView(VIEW_INIT), []);
  const chips = useMemo(() => [...Object.entries(view.f).filter(([, v]) => v).map(([k, v]) => ({ k, label: FIELDS[k], value: v, off: () => setField(k) })), ...(!view.dep ? [{ k: 'dep-off', label: 'Emanet hariç', value: '', off: () => setView((s) => ({ ...s, dep: true })) }] : []), ...(!view.seed ? [{ k: 'seed-off', label: 'Tohum hariç', value: '', off: () => setView((s) => ({ ...s, seed: true })) }] : [])], [view, setField]);
  const retry = useCallback(() => { const bad = Object.keys(run?.state || {}).filter((c) => run.state[c] === 'fail'); if (bad.length) calculate(bad).catch((e) => notify('error', e.message)); }, [run, calculate]);

  const extra = each((k) => stateOf(run?.extra[k])), vendors = extra.vend, prices = stateOf(Object.fromEntries(PRICES.map((k) => [k, extra[k]])));
  const retryExtra = useCallback((kinds) => { const ac = ctl.current; if (ac && run) pool(kinds.flatMap((k) => Object.keys(run.extra[k]).filter((c) => run.extra[k][c] === 'fail').map((c) => [k, c])), AT_ONCE, ([k, c]) => readExtra(k, run.reps[c], ac.signal, (f) => { if (ctl.current === ac) setRun((r) => f(r)); })); }, [run, readExtra]);
  const retryVendors = useCallback(() => retryExtra(['vend']), [retryExtra]), retryPrices = useCallback(() => retryExtra(PRICES), [retryExtra]);

  /** Ekrandaki sonuç seçimden eski mi; karşılaştırma tarihi göstermeyen sayfada o tarihe bakılmaz */
  const dirtyWith = (compare) => Boolean(run && !sameQuery(compare ? run.query : { ...run.query, compare: query.compare }, query));
  const value = { vendors, retryVendors, extra, prices, retryPrices, enabled: MSAL_ENABLED, today, query, setQuery, dir, loadCompanies, run, jobs, hideStage, calculate, retry, dirtyWith, view, setView, toggle, setField, clear, chips, all, rows, find, trend, options: useMemo(() => optionsOf(all, view, find), [all, view, find]) };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Her kutu, ÖTEKİ filtrelerden sonra kalan değerleri gösterir */
function optionsOf(all, view, find) {
  const active = Object.keys(view.f).filter((k) => view.f[k]), base = applyView(all, view, find);
  return Object.fromEntries(Object.keys(FIELDS).map((k) => [k, [...new Set((active.includes(k) ? applyView(all, view, find, k) : base).map((r) => r[k]))].filter(Boolean).sort((a, b) => a.localeCompare(b, 'tr'))]));
}
