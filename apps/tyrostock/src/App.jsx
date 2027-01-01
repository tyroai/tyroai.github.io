import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { pageOf } from './data/nav';
import { pinPalette, setPrefs, usePrefs } from './lib/prefs';
import { StockProvider, useStock } from './lib/store';
import { installTips } from './lib/tips';
import { keys } from './lib/keys';
import { FilterPanel } from './components/FilterPanel';
import { Header, PageHead, Sidebar } from './components/Shell';
import { BrandMark } from './components/Brand';
import { LoadStage } from './components/LoadStage';
import { Drill } from './components/Drill';
import { DayFact, LightProvider, PageHint, Toasts } from './components/Tyro';
import { Btn, Empty, Notices } from './components/ui';
import { Breakdown } from './screens/Breakdown';
import { ErpData } from './screens/ErpData';
import { Help } from './screens/Help';
import { Insights } from './screens/Insights';
import { Login } from './screens/Login';
import { Profile } from './screens/Profile';
import { RawData } from './screens/RawData';
import { Risk } from './screens/Risk';
import { StatusCompare } from './screens/StatusCompare';
import { StatusReport } from './screens/StatusReport';
import { StockReport } from './screens/StockReport';
import { StatusProvider } from './lib/statusStore';

const Home = lazy(() => import('./screens/Home').then((m) => ({ default: m.Home })));
const StatusBoard = lazy(() => import('./screens/StatusBoard').then((m) => ({ default: m.StatusBoard })));
const FILL = new Set(['erp', 'raw', 'stock', 'stok-durumu', 'stok-karsilastirma']);

const readUrl = () => { const p = new URLSearchParams(window.location.search); return { id: pageOf(p.get('sayfa')).id, section: p.get('bolum') || '' }; };
function useRoute() {
  const [at, setAt] = useState(readUrl);
  useEffect(() => { const back = () => setAt(readUrl()); window.addEventListener('popstate', back); return () => window.removeEventListener('popstate', back); }, []);
  const go = useCallback((id, section = '') => {
    const q = new URLSearchParams(); if (id !== 'home') q.set('sayfa', id); if (section) q.set('bolum', section);
    const url = window.location.pathname + (q.size ? `?${q}` : '');
    if (url !== window.location.pathname + window.location.search) window.history.pushState(null, '', url);
    setAt({ id, section });
  }, []);
  return [at, go];
}
function useCompact() {
  const q = '(max-width: 899px)', [on, set] = useState(() => window.matchMedia(q).matches);
  useEffect(() => { const m = window.matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, []);
  return on;
}
const SUBS = { yardim: 'Hangi ekran ne işe yarar, nasıl kullanılır', 'stok-panosu': 'Seçilen günün stoğu, ERP\'den o anda okunur', 'stok-durumu': 'ERP\'deki Stok Durum Raporu, tek ekranda', 'stok-karsilastirma': 'İki gün arasında stoğun nereden nereye geldiği' };
const greeting = () => { const h = new Date().getHours(); return h < 5 ? 'İyi geceler' : h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar'; };

function NoData({ go }) {
  const { auth, erp, fetchErp, importFile } = useStock(), file = useRef(null);
  return (
    <Empty icon={erp.loading ? 'sync' : erp.error ? 'alert' : 'package'} title={erp.loading ? 'ERP verisi çekiliyor' : erp.error ? 'ERP verisi çekilemedi' : 'Henüz stok verisi yok'}>
      {erp.loading ? erp.status : erp.error || (auth.account ? "En güncel yaşlandırma raporunu ERP'den çekin ya da Excel çıktısını yükleyin." : 'Stok yaşlandırma Excel çıktısını yükleyin.')}
      {!erp.loading && <span className="sx-empty-acts">{auth.account && <Btn variant="primary" icon="refresh" onClick={fetchErp}>{erp.error ? 'Yeniden dene' : "ERP'den çek"}</Btn>}<Btn icon="upload" onClick={() => file.current.click()}>Excel yükle</Btn><Btn icon="gear" onClick={() => go('profile', 'data')}>Veri ayarları</Btn></span>}
      <input ref={file} type="file" accept=".xlsx,.xls" hidden onChange={(e) => { importFile(e.target.files[0]); e.target.value = ''; }} />
    </Empty>
  );
}

const TIPS = [matchMedia('(pointer: coarse)').matches ? 'Üstteki kutudan ürün, tesis ya da sorumlu arayabilirsiniz.' : `${keys('K')} ile ürün, tesis ya da sorumlu arayabilirsiniz.`, 'Haritada ülkeden şehre, oradan depoya inebilirsiniz.', 'Kırılım Raporu Excel ve PDF olarak iner.', 'Risk Radarı en eski ve en büyük stokları öne çıkarır.'];
function ErpStage() {
  const { erp, jobs, hideStage } = useStock(), box = useRef(null);
  useEffect(() => { box.current?.focus({ preventScroll: true }); return () => document.getElementById('ts-main')?.focus({ preventScroll: true }); }, []);
  return <div className="ld-cover"><div ref={box} tabIndex={-1}><LoadStage title="Yaşlandırma raporu ERP'den okunuyor" jobs={jobs} done={!erp.loading} onEnd={hideStage} tips={TIPS} action={{ label: 'Arka planda sürsün', onClick: hideStage }} /></div></div>;
}

function Shell() {
  const s = useStock(), { sidebarHidden } = usePrefs(), compact = useCompact();
  const [at, go] = useRoute(), page = pageOf(at.id), scroll = useRef(null);
  const [nav, setNav] = useState(false), [filters, setFilters] = useState(false);
  useEffect(() => { document.title = `${page.label} · tyro Stock`; scroll.current?.scrollTo({ top: 0 }); }, [page.id]);
  useEffect(() => { if (!compact) setNav(false); }, [compact]);
  const fold = () => (compact ? setNav((on) => !on) : setPrefs({ sidebarHidden: !sidebarHidden })), side = useRef(fold); side.current = fold;
  useEffect(() => {
    const key = (e) => { if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === 'b') { e.preventDefault(); side.current(); } };
    document.addEventListener('keydown', key); return () => document.removeEventListener('keydown', key);
  }, []);
  const none = !s.gRows.length, cover = s.erp.stage && page.area !== 'status' && at.id !== 'yardim';
  const body = () => {
    if (at.id === 'profile') return <Profile section={at.section} go={(x) => go('profile', x)} />;
    if (at.id === 'yardim') return <Help section={at.section} go={(x) => go('yardim', x)} open={go} />;
    if (at.id === 'raw') return <RawData />;
    if (page.area === 'status') return { 'stok-panosu': <StatusBoard />, 'stok-durumu': <StatusReport />, 'stok-karsilastirma': <StatusCompare /> }[at.id];
    if (!s.rows.length) return <NoData go={go} />;
    if (at.id === 'erp') return <ErpData />;
    if (none) return <Empty icon="filter" title="Bu seçimle eşleşen stok yok">Aramayı ya da filtreyi gevşetin.<span className="sx-empty-acts"><Btn onClick={s.resetFilters}>Seçimleri temizle</Btn></span></Empty>;
    return { home: <Home />, risk: <Risk />, insights: <Insights />, breakdown: <Breakdown />, stock: <StockReport /> }[at.id];
  };
  const home = at.id === 'home', name = s.auth.account?.name;
  return (
    <div className="ts-root">
      <a className="ts-skip" href="#ts-main" onClick={(e) => { e.preventDefault(); document.getElementById('ts-main').focus(); }}>İçeriğe geç</a>
      <Sidebar page={at.id} go={go} compact={compact} rail={!compact && sidebarHidden} open={nav} close={() => setNav(false)} user={s.user} onLogout={s.auth.account ? s.signOut : undefined} />
      <div className="ts-inset">
        <Header page={page} go={go} compact={compact} rail={sidebarHidden} open={nav} onToggle={fold} />
        {cover && <ErpStage />}
        <div className="ts-scroll" ref={scroll} inert={cover ? true : undefined}>
          <div className="ts-page" data-fill={FILL.has(at.id) ? '' : undefined}>
            <PageHead page={page} bare={at.id === 'profile' || at.id === 'yardim' || page.area === 'status'} filtersOpen={filters} onFilter={() => setFilters(true)} title={home ? (name ? <>{greeting()}, <b translate="no">{name}</b></> : greeting()) : undefined} sub={home ? s.rows.length > 0 && <DayFact /> : SUBS[at.id]} />
            <main className="ts-main" id="ts-main" tabIndex={-1} key={at.id}><PageHint page={page} /><Suspense fallback={<div className="sx-loading" role="status"><i /><i /><i /><i /><i /><i /><span className="tc-sr-only">Yükleniyor</span></div>}>{body()}</Suspense></main>
          </div>
        </div>
      </div>
      {filters && <FilterPanel allRows={at.id === 'erp'} onClose={() => setFilters(false)} />}
      <Notices />
      <Drill />
      <Toasts />
    </div>
  );
}

function Gate() {
  const { auth, authEnabled, login } = useStock();
  const out = authEnabled && !auth.account;
  pinPalette(out);
  if (out && !auth.ready) return <div className="lg-boot" role="status"><BrandMark size={44} /><span className="tc-sr-only">Açılıyor</span></div>;
  return out ? <Login busy={auth.busy} error={auth.error} ready={auth.ready} onEnter={login} /> : <StatusProvider><LightProvider><Shell /></LightProvider></StatusProvider>;
}

export default function App() {
  useEffect(() => { installTips(); }, []);
  return <StockProvider><Gate /></StockProvider>;
}
