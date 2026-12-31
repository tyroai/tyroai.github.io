import { createContext, useCallback, useContext, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { learnPace, paceOf } from './progress';
import { DEMO_ACCOUNT, MSAL_ENABLED, demoSnapshot, fetchErpData, initMsal, loginRedirect, logout } from '../dataverseService';
import { buildD, buildDWorld } from './stock';
import { FILTER_INIT, calcFilter, matchFilter, facetsOf, searchRows } from './filters';
import { readStockFile } from './xlsx';
import { notify } from './notify';

// UYGULAMA DURUMU: satırlar, ortak filtre, ERP bağlantısı ve oturum. Ekranlar yalnız buradan okur.
//   rows: bütün satırlar · calcRows: hesaba girenler · gRows: hesaba girenler + arama + filtre · rawRows: bütün satırlar + arama + filtre
// Depolama anahtarları (tyrostock.v10.*) eski sürümle aynıdır: kayıtlı veri ve seçimler korunur.
const Ctx = createContext(null);
export const useStock = () => useContext(Ctx);

const load = (key, ok, fallback) => { try { const v = JSON.parse(localStorage.getItem(key)); return ok(v) ? v : fallback; } catch { return fallback; } };
const save = (key, value) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value); return true; } catch { return false; } };

// Ham Veriler ekranında gösterilen alanlar (onaylı liste)
/** Yaşlandırma güncellemesinin adımları: ad, birim, ilk seferde beklenen süre (ms) */
const STEPS = [['date', 'Rapor günü', '', 1500], ['records', 'Stok kayıtları', '', 5500], ['projects', 'Projeler', '', 2000], ['names', 'Traderlar', '', 1200]];
const ERP_KEEP = new Set(['mserp_inventcolorid', 'mserp_closingpricemst', 'mserp_purchlifo', 'mserp_purchpricemst', 'mserp_amountmst', 'mserp_qty', 'mserp_itemname', 'mserp_headerreportdate', 'mserp_companyid', 'mserp_etgproductlevel03name', 'mserp_sfilotid', 'mserp_purchweav', 'mserp_amountsec', 'mserp_itemid', 'mserp_inventsizeid', 'mserp_inventdimension1', 'mserp_etgproductlevel02name', 'mserp_inventlocationid', 'mserp_prodweav', 'mserp_purchfifo', 'mserp_purchpricesec', 'mserp_prodfifo', 'mserp_prodlifo', 'mserp_vesselassignmentid', 'mserp_etgproductlevel01name', 'mserp_inventsiteid', 'mserp_inventsitename', 'mserp_pricesec', 'mserp_companyname', 'mserp_product', 'mserp_closingpricesec', 'mserp_pricemst', 'mserp_etgproductlevel04name', 'mserp_inventbatchid', 'mserp_inventdimension2', 'versionnumber', 'mserp_inventlocationname', 'mserp_traderid', 'mserp_maintraderid', 'mserp_tradername', 'mserp_maintradername']);

export function StockProvider({ children }) {
  const [rows, setRows] = useState(() => demoSnapshot().rows);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState(() => ({ ...FILTER_INIT, ...load('tyrostock.v10.gfilter', (v) => v && typeof v === 'object', {}) }));
  const [incTransit, setIncTransit] = useState(() => localStorage.getItem('tyrostock.v10.inc_transit') === '1');
  const [incFark, setIncFark] = useState(() => localStorage.getItem('tyrostock.v10.inc_fark') === '1');
  const query = useDeferredValue(search);

  useEffect(() => {
    if (!save('tyrostock.v10.rows', rows.length ? JSON.stringify(rows) : null)) notify('warn', 'Veri tarayıcıya kaydedilemedi (yer yok). Sayfa yenilenirse yeniden çekmeniz gerekir.');
  }, [rows]);
  useEffect(() => { save('tyrostock.v10.gfilter', JSON.stringify(filter)); }, [filter]);
  useEffect(() => { save('tyrostock.v10.gemini_key', null); }, []);   // kaldırılan sohbetten kalan anahtar tarayıcıda durmasın
  useEffect(() => { save('tyrostock.v10.inc_transit', incTransit ? '1' : '0'); }, [incTransit]);
  useEffect(() => { save('tyrostock.v10.inc_fark', incFark ? '1' : '0'); }, [incFark]);

  const filterCount = useMemo(() => Object.values(filter).filter(Boolean).length, [filter]);
  const calcRows = useMemo(() => calcFilter(rows, incTransit, incFark), [rows, incTransit, incFark]);
  const options = useMemo(() => facetsOf(calcRows, filter), [calcRows, filter]);
  const narrow = useCallback((list) => { const r = searchRows(list, query); return filterCount ? r.filter((x) => matchFilter(x, filter)) : r; }, [query, filter, filterCount]);
  const gRows = useMemo(() => narrow(calcRows), [narrow, calcRows]);
  const rawRows = useMemo(() => narrow(rows), [narrow, rows]);
  const D = useMemo(() => buildD(gRows), [gRows]);
  const DW = useMemo(() => buildDWorld(gRows), [gRows]);
  const resetFilters = useCallback(() => { setFilter(FILTER_INIT); setSearch(''); }, []);

  // ── Oturum ──
  const [auth, setAuth] = useState({ ready: true, account: DEMO_ACCOUNT, busy: false, error: '' });
  useEffect(() => {
    if (!MSAL_ENABLED) return undefined;
    let live = true;
    initMsal().then((inst) => live && setAuth((a) => ({ ...a, ready: true, account: inst?.getAllAccounts()[0] || null })))
      .catch(() => live && setAuth((a) => ({ ...a, ready: true, error: 'Oturum hizmetine ulaşılamadı. Sayfayı yenileyip yeniden deneyin.' })));
    return () => { live = false; };
  }, []);
  const login = useCallback(async () => {
    setAuth((a) => ({ ...a, busy: true, error: '' }));
    try { await loginRedirect(); } catch (e) { setAuth((a) => ({ ...a, busy: false, error: e.errorCode === 'user_cancelled' ? '' : 'Giriş tamamlanamadı. Yeniden deneyin.' })); }
  }, []);
  const signOut = useCallback(async () => { try { await logout(auth.account); } catch { /* yönlendirme sürüyor */ } setAuth((a) => ({ ...a, account: null })); }, [auth.account]);

  // ── ERP ──
  const [erp, setErp] = useState(() => { const { rawRecords: raw, reportDate: date } = demoSnapshot(); return { steps: {}, stage: false, loading: false, status: '', error: '', raw, fields: Object.keys(raw[0]).filter((k) => ERP_KEEP.has(k)), date }; });
  const fetchErp = useCallback(async () => {
    if (!auth.account) { notify('warn', 'ERP verisi çekmek için Microsoft hesabıyla giriş gerekir.'); return; }
    setErp((e) => ({ ...e, steps: {}, stage: true, loading: true, error: '', status: 'Bağlanılıyor…' }));
    const began = {};
    const onStep = (key, state, note) => {
      if (state === 'busy') began[key] = Date.now(); else learnPace(`aging|${key}`, Date.now() - began[key]);
      setErp((e) => ({ ...e, steps: { ...e.steps, [key]: { state, at: began[key], note } } }));
    };
    try {
      const res = await fetchErpData(auth.account, (s) => setErp((e) => ({ ...e, status: s.replace(/\.\.\./g, '…') })), onStep);
      const raw = res.rawRecords || [];
      const fields = raw.length ? Object.keys(raw[0]).filter((k) => !k.includes('@') && !k.startsWith('_') && ERP_KEEP.has(k)) : [];
      setRows(res.rows);
      setErp((e) => ({ ...e, loading: false, status: '', error: '', raw, fields, date: res.reportDate || null }));
      notify('ok', `ERP verisi güncellendi: ${res.rows.length.toLocaleString('tr-TR')} satır.`);
    } catch (e) {
      const error = e.message || 'Veri çekilemedi.';
      setErp((x) => ({ ...x, stage: false, loading: false, status: '', error }));
      notify('error', `ERP verisi çekilemedi: ${error}`);
    }
  }, [auth.account]);
  const hideStage = useCallback(() => setErp((e) => ({ ...e, stage: false })), []);
  const jobs = useMemo(() => STEPS.map(([key, label, unit, guess]) => { const s = erp.steps[key]; return { key, label, state: s?.state || 'wait', at: s?.at, want: paceOf(`aging|${key}`, guess), note: s?.note == null ? '' : typeof s.note === 'number' ? `${s.note.toLocaleString('tr-TR')}${unit}` : s.note }; }), [erp.steps]);
  const importFile = useCallback(async (file) => {
    if (!file) return;
    try { const imp = await readStockFile(file); setRows(imp); notify('ok', `${file.name}: ${imp.length.toLocaleString('tr-TR')} satır yüklendi.`); } catch (e) { notify('error', `Dosya okunamadı: ${e.message}`); }
  }, []);

  const value = {
    rows, setRows, calcRows, gRows, rawRows, D, DW, search, setSearch, query, filter, setFilter, filterCount, resetFilters, options,
    incTransit, setIncTransit, incFark, setIncFark, auth, login, signOut, erp, jobs, hideStage, fetchErp, importFile,
    user: { name: auth.account?.name || 'Yerel oturum', email: auth.account?.username || '', role: 'tyro Stock' }, authEnabled: MSAL_ENABLED,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
