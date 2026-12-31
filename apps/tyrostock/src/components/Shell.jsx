import { useEffect, useMemo, useRef, useState } from 'react';
import { HELP, NAV, PAGES } from '../data/nav';
import { suggest } from '../lib/filters';
import { fN } from '../lib/format';
import { dmy } from '../lib/status';
import { useStatus } from '../lib/statusStore';
import { useStock } from '../lib/store';
import { BrandMark, BrandWord } from './Brand';
import { Icon } from './Icons';
import { LoadPct } from './LoadStage';
import { UserMenu } from './UserMenu';
import { TyroAppSwitcher } from '../tyro-brand/TyroAppSwitcher.jsx';
import { Btn } from './ui';
import { hasWords, words } from '../lib/text';

const foldKey = (key) => `tyrostock.nav.open.${key}`;
/** Alt menü: kapalı başlar, açılırsa hatırlanır; içindeki sayfaya başka yerden gidilince açılır. Dar çubukta satırlar düz dizilir */
function SubMenu({ item, page, row }) {
  const inside = item.items.some((n) => n.id === page), [open, setOpen] = useState(() => { try { return inside || Boolean(localStorage.getItem(foldKey(item.key))); } catch { return inside; } });
  useEffect(() => { if (inside) setOpen(true); }, [page]);
  const flip = () => { setOpen(!open); try { if (open) localStorage.removeItem(foldKey(item.key)); else localStorage.setItem(foldKey(item.key), '1'); } catch { /* depolama kapalı */ } };
  return (
    <>
      <button type="button" className="ts-row" aria-expanded={open} aria-controls={`ts-sub-${item.key}`} data-inside={inside && !open ? '' : undefined} onClick={flip}><Icon name={item.icon} size={19} /><span className="ts-label">{item.label}</span><span className="ts-fold"><Icon name="down" size={15} /></span></button>
      <div className="ts-sub" id={`ts-sub-${item.key}`} role="group" aria-label={item.label} hidden={!open}>{item.items.map(row)}</div>
    </>
  );
}

// UYGULAMA KABUĞU: kenar çubuğu + header + sayfa başlığı. Ölçüler tyro web ve tyro care ile aynı.
export function Sidebar({ page, go, rail, compact, open, close, user, onLogout }) {
  const ref = useRef(null);
  useEffect(() => { if (compact && open) ref.current?.querySelector('[aria-current="page"], .ts-row')?.focus({ preventScroll: true }); }, [compact, open]);
  const select = (id) => { go(id); close(); };
  const row = (n) => <button key={n.id} type="button" className="ts-row" aria-current={page === n.id ? 'page' : undefined} aria-label={rail ? n.label : undefined} title={rail ? n.label : undefined} onClick={() => select(n.id)}><Icon name={n.icon} size={19} />{!rail && <span className="ts-label">{n.short || n.label}</span>}</button>;
  return (
    <>
      {compact && open && <div aria-hidden="true" className="ts-scrim" onClick={close} />}
      <aside ref={ref} className="ts-side" id="ts-sidebar" aria-label="Menü" data-collapsed={rail ? '' : undefined} data-drawer={compact ? '' : undefined} data-open={compact && open ? '' : undefined} inert={compact && !open ? true : undefined}>
        <div className="ts-brandrow"><button type="button" className="ts-brand" onClick={() => select('home')} title="Yaşlandırma">{rail ? <><BrandMark size={26} /><span className="tc-sr-only">tyro Stock</span></> : <BrandWord />}</button>{!rail && <TyroAppSwitcher current="stock" />}</div>
        <nav aria-label="Sayfalar" className="ts-nav">
          {NAV.map((g) => (
            <div key={g.key} role="group" aria-label={g.label}>
              {rail ? <hr className="ts-railline" /> : <div className="ts-section">{g.label}</div>}
              {g.items.map((n) => (!n.items ? row(n) : rail ? n.items.map(row) : <SubMenu key={n.key} item={n} page={page} row={row} />))}
            </div>
          ))}
        </nav>
        <div className="ts-helprow">{row(HELP)}</div>
        <UserMenu rail={rail} compact={compact} user={user} closeNav={close} onProfile={() => go('profile')} onSettings={() => go('profile', 'data')} onLogout={onLogout} />
      </aside>
    </>
  );
}

/** Ortak arama: bütün ekranları filtreler; öneriler filtre, sayfalar kısayoldur. Ctrl+K odaklar */
function Search({ go }) {
  const { search, setSearch, options, setFilter, gRows } = useStock();
  const [open, setOpen] = useState(false), [at, setAt] = useState(-1);
  const box = useRef(null), input = useRef(null);
  const groups = useMemo(() => (open ? suggest(options, search) : []), [open, options, search]);
  const pages = useMemo(() => { const w = words(search); return PAGES.filter((p) => hasWords(p.label, w)); }, [search]);
  const flat = [...groups.flatMap((g) => g.matches.map((v) => ({ k: g.k, v }))), ...pages.map((p) => ({ page: p.id }))];
  useEffect(() => { setAt(-1); }, [search]);
  useEffect(() => {
    const key = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus(); input.current?.select(); setOpen(true); } };
    const down = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('keydown', key); document.addEventListener('pointerdown', down, true);
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', down, true); };
  }, []);
  useEffect(() => { box.current?.querySelector('[data-at]')?.scrollIntoView({ block: 'nearest' }); }, [at]);
  const run = (x) => { setOpen(false); if (x.page) { setSearch(''); go(x.page); } else { setFilter((f) => ({ ...f, [x.k]: x.v })); setSearch(''); } input.current?.blur(); };
  const onKey = (e) => {
    if (e.key === 'Escape') { if (open) setOpen(false); else { setSearch(''); input.current.blur(); } }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setAt((n) => Math.min(flat.length - 1, n + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((n) => Math.max(-1, n - 1)); }
    else if (e.key === 'Enter') { if (at >= 0 && flat[at]) run(flat[at]); else setOpen(false); }
  };
  let n = -1;
  const row = (x, body) => { n += 1; const i = n; return <button key={`${x.k || 'p'}-${x.v || x.page}`} type="button" role="option" tabIndex={-1} aria-selected={at === i} data-at={at === i ? '' : undefined} className="ts-pop-item" onPointerEnter={() => setAt(i)} onClick={() => run(x)}>{body}</button>; };
  return (
    <div className="ts-searchbox" ref={box} role="search">
      <div className="ts-search" data-on={search ? '' : undefined}>
        <Icon name="search" size={16} />
        <input ref={input} type="text" value={search} role="combobox" aria-expanded={open} aria-controls="ts-found" aria-keyshortcuts="Control+K" aria-label="Ara" placeholder="Ürün, tesis, trader ara" onFocus={() => setOpen(true)} onChange={(e) => { setSearch(e.target.value); setOpen(true); }} onKeyDown={onKey} />
        {search ? <button type="button" className="tc-field-x" aria-label="Aramayı temizle" onClick={() => { setSearch(''); input.current?.focus(); }}><Icon name="close" size={14} /></button> : <kbd>Ctrl K</kbd>}
      </div>
      {open && (
        <div className="ts-pop ts-found" id="ts-found" role="listbox" aria-label="Arama sonuçları">
          {search.trim() && <p className="ts-found-note">«{search.trim()}» için <b>{fN(gRows.length)}</b> satır. Bütün ekranlar bu aramaya göre filtreleniyor.</p>}
          {groups.map((g) => <div key={g.k} role="group" aria-label={g.l}><div className="ts-pop-label">{g.l}</div>{g.matches.map((v) => row({ k: g.k, v }, <><span className="ts-label">{v}</span><small>Filtrele</small></>))}</div>)}
          {pages.length > 0 && <div role="group" aria-label="Sayfalar"><div className="ts-pop-label">Sayfalar</div>{pages.map((p) => row({ page: p.id }, <><Icon name={p.icon} size={16} /><span className="ts-label">{p.label}</span></>))}</div>}
        </div>
      )}
    </div>
  );
}

const fmtDate = (d) => { const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? `${m[3]}.${m[2]}.${m[1]}` : ''; };
export function Header({ page, go, rail, compact, open, onToggle }) {
  const { rows, gRows, erp, jobs } = useStock(), { run } = useStatus(), status = page.area === 'status';
  return (
    <header className="ts-header">
      <button type="button" className="ts-iconbtn" aria-controls="ts-sidebar" aria-expanded={compact ? open : !rail} aria-label="Kenar çubuğunu aç ya da kapat" title="Kenar çubuğu" onClick={onToggle}><Icon name="sidebar" size={20} /></button>
      <span className="ts-vline" aria-hidden="true" />
      <div className="ts-crumbs"><button type="button" translate="no" className="ts-crumb-root" onClick={() => go('home')}>tyro Stock</button>{page.group && <><i aria-hidden="true">›</i><span className="ts-crumb-mid">{page.group}</span></>}{page.parent && <><i aria-hidden="true">›</i><span className="ts-crumb-mid">{page.parent}</span></>}<i aria-hidden="true">›</i><b>{page.label}</b></div>
      <span className="ts-grow" />
      {status && run && !compact && <div className="ts-counter" title={run.at ? `ERP'den ${run.at.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })} saatinde okundu` : run.busy ? 'ERP okunuyor' : 'Rapor alınamadı'}><i data-live={run.busy ? 'busy' : Object.keys(run.errors).some((c) => run.state[c] === 'fail') ? 'error' : 'ok'} /><span>Rapor tarihi <b>{dmy(run.query.date)}</b></span>{run.at && <span>okundu <b>{run.at.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}</b></span>}</div>}
      {!status && rows.length > 0 && !compact && (
        <div className="ts-counter" title={erp.loading ? erp.status : 'Filtreden sonra kalan satır / bütün satırlar'}>
          <i data-live={erp.loading ? 'busy' : erp.error ? 'error' : 'ok'} />{erp.loading ? <span>Güncelleniyor{!erp.stage && <> <b><LoadPct jobs={jobs} /></b></>}</span> : <>{erp.date && <span>Rapor tarihi <b>{fmtDate(erp.date)}</b></span>}<span><b>{fN(gRows.length)}</b> / {fN(rows.length)} satır</span></>}
        </div>
      )}
      {!status && <Search go={go} />}
    </header>
  );
}

/** Sayfa başlığı: solda ad, sağda sayfanın kendi eylemleri + ortak filtre + veri yenileme */
export function PageHead({ page, title, sub, children, onFilter, filtersOpen, bare }) {
  const { filterCount, incTransit, incFark, rows, erp, fetchErp, authEnabled } = useStock();
  const n = filterCount + (incTransit ? 1 : 0) + (incFark ? 1 : 0);
  return (
    <header className="ts-pagehead">
      <div className="ts-pagetitle"><h1>{title || page.label}</h1>{sub && <p>{sub}</p>}</div>
      <div className="ts-actions">
        {children}
        {!bare && page.id !== 'raw' && rows.length > 0 && <Btn icon="filter" active={n > 0} aria-expanded={filtersOpen} aria-haspopup="dialog" onClick={onFilter}>Filtreler{n > 0 && <em className="tc-num">{n}</em>}</Btn>}
        {!bare && authEnabled && rows.length > 0 && <Btn variant="primary" icon="refresh" disabled={erp.loading} data-busy={erp.loading ? '' : undefined} onClick={fetchErp}>{erp.loading ? 'Güncelleniyor…' : 'Verileri güncelle'}</Btn>}
      </div>
    </header>
  );
}
