import '../styles/load.css';
import { useEffect, useRef, useState } from 'react';
import { fN } from '../lib/format';
import { isSlow, percentOf } from '../lib/progress';
import { CrateStack } from './CrateStack';
import { Icon } from './Icons';

// YÜKLEME EKRANI: büyük yüzde, dolan palet, biten işlerin gerçek sonucu ve ekranı öğreten kısa ipuçları.
const TIP_MS = 4500, SHOWN = 8;

/** Yumuşak ilerleyen yüzde. `done` olunca kalan bölümü yarım saniyede tamamlar, sonra `onEnd` */
export function useProgress(jobs, done, onEnd) {
  const first = useRef(null); if (first.current == null) first.current = percentOf(jobs, Date.now());
  const live = useRef({ pct: first.current, done }), input = useRef(null), [pct, setPct] = useState(Math.floor(first.current)), [slow, setSlow] = useState(false);
  input.current = { jobs, done, onEnd };
  useEffect(() => {
    let raf = 0, last = performance.now(), ended = 0;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000), s = live.current, { jobs: j, done: d, onEnd: end } = input.current; last = now; s.done = d;
      if (d) { s.pct = calm ? 100 : Math.min(100, s.pct + Math.max(60, (100 - s.pct) * 9) * dt); if (s.pct >= 100) { ended ||= now; if (now - ended > (calm ? 0 : 420)) { end?.(); return; } } }
      else { ended = 0; s.pct = Math.max(s.pct, s.pct + (percentOf(j, Date.now()) - s.pct) * (1 - Math.exp(-dt * 5))); }
      setPct(Math.floor(s.pct)); setSlow(!d && isSlow(j, Date.now()));
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    // Arka plandaki sekmede çizim durur: iş bitmişse beklemeden kapanır
    const hidden = setInterval(() => { if (document.hidden && input.current.done) input.current.onEnd?.(); }, 1000);
    return () => { cancelAnimationFrame(raf); clearInterval(hidden); };
  }, []);
  return { pct, slow, live };
}

const RANK = { busy: 0, ok: 1, fail: 1, wait: 2 };
/** jobs: [{ key, label, state, at, want, note }] · action: { label, onClick } */
export function LoadStage({ title, jobs, done, onEnd, tips, action, unit = 'adım' }) {
  const { pct, slow, live } = useProgress(jobs, done, onEnd), [tip, setTip] = useState(0);
  useEffect(() => { const t = setInterval(() => setTip((n) => n + 1), TIP_MS); return () => clearInterval(t); }, []);
  const ready = jobs.filter((j) => j.state === 'ok' || j.state === 'fail').length, busy = jobs.filter((j) => j.state === 'busy').map((j) => j.label);
  const list = jobs.length > SHOWN ? [...jobs].sort((a, b) => RANK[a.state] - RANK[b.state]).slice(0, SHOWN) : jobs;
  const now = done ? 'Hazır' : slow ? 'ERP şu an yavaş yanıt veriyor, okuma sürüyor' : busy.length ? `${busy.slice(0, 3).join(', ')} okunuyor` : 'Bağlanılıyor';
  return (
    <section className="ld" data-done={done ? '' : undefined} aria-label={title}>
      <CrateStack state={live} />
      <div className="ld-text">
        <p className="ld-eyebrow"><i />{title}</p>
        <div className="ld-num" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={title}><small>%</small>{pct}</div>
        <p className="ld-now" role="status" key={now}>{now}</p>
        <ul className="ld-jobs">
          {list.map((j) => <li key={j.key} data-state={j.state}><span className="ld-dot">{j.state === 'ok' ? <Icon name="check" size={12} w={2.6} /> : j.state === 'fail' ? <Icon name="close" size={12} w={2.6} /> : null}</span><span>{j.label}</span>{j.state === 'fail' ? <b>okunamadı</b> : j.note && <b>{j.note}</b>}</li>)}
          {jobs.length > SHOWN && <li className="ld-more">{fN(ready)} / {fN(jobs.length)} {unit}</li>}
        </ul>
        <div className="ld-foot"><p className="ld-tip" key={tip} aria-hidden="true"><Icon name="idea" size={16} /><span>{tips[tip % tips.length]}</span></p>{action && !done && <button type="button" className="ld-act" onClick={action.onClick}>{action.label}</button>}</div>
      </div>
      <span className="ld-line" aria-hidden="true"><i style={{ scale: `${pct / 100} 1` }} /></span>
    </section>
  );
}

/** İnce şerit: ekranda zaten rakam varken (şirket ekleme, "Gelenleri göster") */
export function LoadBar({ jobs }) {
  const { pct } = useProgress(jobs, false), busy = jobs.filter((j) => j.state === 'busy').map((j) => j.label);
  return <div className="ld-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Kalan şirketler okunuyor"><b>%{pct}</b><span>{busy.length ? `${busy.slice(0, 3).join(', ')} okunuyor` : 'Bağlanılıyor'}. Toplamlar okunan şirketleri kapsar.</span><i><i style={{ scale: `${pct / 100} 1` }} /></i></div>;
}
/** Küçük yüzde: arka planda süren güncelleme (düğme ve üst çubuk) */
export const LoadPct = ({ jobs }) => <>%{useProgress(jobs, false).pct}</>;
