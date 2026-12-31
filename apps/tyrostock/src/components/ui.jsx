import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { BK, bandOf } from '../lib/aging';
import { fN, fmtTon, pct } from '../lib/format';
import { dismiss, useNotices } from '../lib/notify';
import { Icon } from './Icons';
import { hasWords, words } from '../lib/text';

// ORTAK BİLEŞENLER: düğme, sekme, kart, yaş gösterimi, yan panel, seçim kutusu. Ekranlar kendi düğmesini ya da kartını çizmez.
const on = (v) => (v ? '' : undefined);

export const Btn = ({ variant = 'ghost', size, icon, children, active, ...p }) => (
  <button type="button" className="tc-btn" data-variant={variant} data-size={size} data-on={on(active)} {...p}>{icon && <Icon name={icon} size={16} w={1.7} />}{children}</button>
);
export const IconBtn = ({ icon, label, danger, size = 17, ...p }) => <button type="button" className="tc-iconbtn" aria-label={label} title={label} data-danger={on(danger)} {...p}><Icon name={icon} size={size} w={1.7} /></button>;

export const Seg = ({ options, value, onChange, label }) => (
  <div className="cd-seg" role="group" aria-label={label}>
    {options.map(([k, l, icon]) => <button key={String(k)} type="button" className="cd-segbtn" aria-pressed={value === k} onClick={() => onChange(k)}>{icon && <Icon name={icon} size={15} />}{l}</button>)}
  </div>
);

/** Uzun açıklama: «i» simgesi (lib/tips.js) */
export function Info({ children, label = 'Açıklama' }) {
  const id = useId();
  return <span className="tc-tip"><button type="button" className="tc-i" aria-label={label} aria-describedby={id}><Icon name="info" size={15} /></button><span id={id} className="tc-tip-text" hidden>{children}</span></span>;
}

export const Card = ({ title, info, note, right, className = '', children, flush, ...p }) => (
  <section className={`cd-card ${className}`} data-flush={on(flush)} {...p}>
    {title && <header className="cd-head"><div className="tc-title"><h2>{title}</h2>{info && <Info>{info}</Info>}</div>{note && <small>{note}</small>}{right}</header>}
    {children}
  </section>
);

/** Yaş: renk noktası + gün. Renk tek başına anlam taşımaz, gün her zaman yazılır */
export const Age = ({ d, unit = ' gün' }) => { const b = bandOf(d); return <span className="sx-age" data-band={b.k}><i style={{ background: b.c }} />{fN(d)}{unit}</span>; };

/** Yaş dağılımı çubuğu: ag = { dilim: kg } */
export function AgingBar({ ag, total, thin, onPick, unit = fmtTon }) {
  const sum = total || Object.values(ag).reduce((s, v) => s + v, 0);
  if (!sum) return <div className="sx-stack" data-thin={on(thin)} data-empty="" />;
  return (
    <div className="sx-stack" data-thin={on(thin)}>
      {BK.filter((b) => ag[b.k] > 0).map((b) => {
        const tip = `${b.k} gün\n${unit(ag[b.k])} · ${pct((ag[b.k] / sum) * 100)}`, style = { flexGrow: ag[b.k] / sum, background: b.c };
        return onPick ? <button key={b.k} type="button" style={style} data-tip={tip} aria-label={tip.replace('\n', ': ')} onClick={() => onPick(b.k)} /> : <i key={b.k} style={style} data-tip={tip} />;
      })}
    </div>
  );
}
export const AgingLegend = () => <ul className="sx-legend">{BK.map((b) => <li key={b.k}><i style={{ background: b.c }} />{b.k}</li>)}</ul>;

/** Oran çubuğu (tek seri) */
export const Meter = ({ v, max, color, tip }) => <span className="sx-meter" data-tip={tip}><i style={{ width: `${max > 0 ? Math.max(1.5, (v / max) * 100) : 0}%`, background: color }} /></span>;

export const Empty = ({ icon = 'package', title, children }) => <div className="sx-empty"><span><Icon name={icon} size={24} /></span><b>{title}</b>{children && <p>{children}</p>}</div>;

/** Odağı kabın içinde tutar, Esc ile kapatır, kapanınca eski yerine döndürür */
export function useDialog(onClose) {
  const ref = useRef(null), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const back = document.activeElement, el = ref.current;
    if (!el.contains(document.activeElement)) (el.querySelector('[data-autofocus]') || el).focus({ preventScroll: true });
    const key = (e) => {
      if (e.key === 'Escape') { if (e.defaultPrevented) return; e.preventDefault(); close.current(); return; }
      if (e.key !== 'Tab') return;
      const f = [...el.querySelectorAll('button:not(:disabled), input:not(:disabled), select, textarea, a[href], [tabindex="0"]')].filter((x) => x.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1], at = document.activeElement;
      if (e.shiftKey && (at === first || at === el)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && at === last) { e.preventDefault(); first.focus(); }
    };
    el.addEventListener('keydown', key);
    return () => { el.removeEventListener('keydown', key); back?.focus?.({ preventScroll: true }); };
  }, []);
  return ref;
}

/** Sağdan açılan ayrıntı paneli */
export function Drawer({ title, sub, onClose, onBack, wide, tools, children, foot }) {
  const ref = useDialog(onClose), id = useId();
  return (
    <div className="sx-layer">
      <div className="sx-scrim" aria-hidden="true" onClick={onClose} />
      <section ref={ref} className="sx-drawer" data-wide={on(wide)} role="dialog" aria-modal="true" aria-labelledby={id} tabIndex={-1}>
        <header className="sx-drawer-head">
          {onBack && <IconBtn icon="left" label="Geri" onClick={onBack} />}
          <div><h2 id={id}>{title}</h2>{sub && <p>{sub}</p>}</div>
          {tools}<IconBtn icon="close" label="Kapat" onClick={onClose} />
        </header>
        <div className="sx-drawer-body">{children}</div>
        {foot && <footer className="sx-drawer-foot">{foot}</footer>}
      </section>
    </div>
  );
}

/** Aranabilir seçim kutusu: seçenek çoksa yazarak daraltılır */
export function Combo({ label, value, options, onChange, all = 'Hepsi' }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState(''), [at, setAt] = useState(0), id = useId(), box = useRef(null), input = useRef(null), list = useRef(null);
  const hits = useMemo(() => { const w = words(q); return w.length ? options.filter((o) => hasWords(o, w)) : options; }, [q, options]);
  const shown = hits.slice(0, 120), items = q.trim() ? shown : ['', ...shown];
  useEffect(() => { if (!open) return undefined; const down = (e) => { if (!box.current?.contains(e.target)) setOpen(false); }; document.addEventListener('pointerdown', down, true); return () => document.removeEventListener('pointerdown', down, true); }, [open]);
  useEffect(() => { setAt(0); }, [q]);
  useEffect(() => { list.current?.querySelector('[data-at]')?.scrollIntoView({ block: 'nearest' }); }, [at, open]);
  const pick = (v) => { onChange(v); setOpen(false); setQ(''); };
  const key = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (!open) setOpen(true); else setAt((n) => Math.min(items.length - 1, n + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((n) => Math.max(0, n - 1)); }
    else if (e.key === 'Enter' && open) { e.preventDefault(); if (items[at] !== undefined) pick(items[at]); }
    else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); setQ(''); }
    else if (e.key === 'Tab') setOpen(false);
  };
  return (
    <div className="tc-combo" ref={box} data-set={on(value)}>
      <label htmlFor={id}>{label}</label>
      <div className="tc-field">
        <input id={id} ref={input} role="combobox" autoComplete="off" aria-expanded={open} aria-controls={`${id}-l`} placeholder={value || all} value={open ? q : value} title={value || undefined} onChange={(e) => { setQ(e.target.value); setOpen(true); }} onClick={() => setOpen(true)} onKeyDown={key} />
        {value ? <button type="button" className="tc-field-x" aria-label={`${label} seçimini temizle`} onClick={() => pick('')}><Icon name="close" size={14} /></button> : <Icon name="down" size={15} />}
      </div>
      {open && (
        <ul id={`${id}-l`} ref={list} role="listbox" className="tc-options">
          {items.map((o, i) => <li key={o || '—'} role="option" aria-selected={o === value} data-at={on(i === at)} title={o} onPointerDown={(e) => { e.preventDefault(); pick(o); }} onPointerEnter={() => setAt(i)}><span>{o || all}</span>{o === value && <Icon name="check" size={14} />}</li>)}
          {!hits.length && <li className="tc-options-none">Eşleşen seçenek yok</li>}
          {hits.length > shown.length && <li className="tc-options-none">{fN(hits.length - shown.length)} seçenek daha var, yazarak daraltın</li>}
        </ul>
      )}
    </div>
  );
}

export const SearchField = ({ value, onChange, placeholder, label }) => (
  <div className="tc-field tc-searchfield"><Icon name="search" size={15} /><input type="text" value={value} placeholder={placeholder} aria-label={label || placeholder} onChange={(e) => onChange(e.target.value)} />{value && <button type="button" className="tc-field-x" aria-label="Aramayı temizle" onClick={() => onChange('')}><Icon name="close" size={14} /></button>}</div>
);

export const Check = ({ checked, onChange, label, children }) => <label className="tc-check"><input type="checkbox" checked={checked} aria-label={children ? undefined : label} onChange={(e) => onChange(e.target.checked)} /><span aria-hidden="true"><Icon name="check" size={12} w={2.6} /></span>{children}</label>;
export const Switch = ({ checked, onChange, children, hint }) => <label className="tc-switchrow"><span><b>{children}</b>{hint && <small>{hint}</small>}</span><input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} /><i aria-hidden="true" /></label>;

/** Kolon taşıma notu; sıra değiştiyse geri alma düğmesi */
export const ColumnNote = ({ cols }) => (cols.moved ? <Btn size="sm" icon="refresh" onClick={cols.reset}>Kolonları varsayılana döndür</Btn> : <small className="cx-hint">Kolonu taşımak için başlığını sağa ya da sola sürükleyin.</small>);

export function Pager({ page, pages, total, size, onPage, children }) {
  if (pages <= 1) return <div className="tc-pager"><small>{fN(total)} satır</small>{children}</div>;
  const near = [...new Set([0, page - 1, page, page + 1, pages - 1])].filter((n) => n >= 0 && n < pages).sort((a, b) => a - b);
  return (
    <nav className="tc-pager" aria-label="Sayfalar">
      <small>{fN(page * size + 1)}–{fN(Math.min(total, (page + 1) * size))} / {fN(total)} satır</small>
      {children}
      <span>
        <IconBtn icon="left" label="Önceki sayfa" disabled={page === 0} onClick={() => onPage(page - 1)} />
        {near.map((n, i) => <span key={n}>{i > 0 && n - near[i - 1] > 1 && <em>…</em>}<button type="button" aria-current={n === page ? 'page' : undefined} onClick={() => onPage(n)}>{n + 1}</button></span>)}
        <IconBtn icon="right" label="Sonraki sayfa" disabled={page >= pages - 1} onClick={() => onPage(page + 1)} />
      </span>
    </nav>
  );
}

/** Sıralanabilir sütun başlığı */
export const SortTh = ({ k, sort, onSort, num, children, ...p }) => {
  const active = sort.k === k;
  return <th scope="col" data-num={on(num)} aria-sort={active ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'} {...p}><button type="button" onClick={() => onSort({ k, dir: active ? -sort.dir : num ? -1 : 1 })}>{children}<span aria-hidden="true" data-dir={active ? (sort.dir > 0 ? 'up' : 'down') : undefined}><Icon name={active ? 'down' : 'sort'} size={13} /></span></button></th>;
};

const TONE = { ok: 'ok', warn: 'alert', error: 'alert' };
export const Notices = () => <div className="tc-notices" role="status" aria-live="polite">{useNotices().map((n) => <div key={n.id} data-tone={n.tone}><Icon name={TONE[n.tone]} size={17} /><span>{n.text}</span><IconBtn icon="close" label="Bildirimi kapat" size={14} onClick={() => dismiss(n.id)} /></div>)}</div>;
