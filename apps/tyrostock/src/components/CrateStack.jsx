import { useEffect, useRef } from 'react';
import { B, BOX, H, W, bounce, clamp, colorsAt, crate } from '../lib/crates';

// YÜKLEME GÖRSELİ: 5 × 5 × 4 = 100 kutuluk palet. Her yüzde bir kutudur; palet dolunca veri hazırdır.
// Fare: altındaki kutular aralanıp ışıldar. Tıklama: paletten bir dalga geçer.
const N = 5, LAYERS = 4, FALL = 0.62, DROP = 170, REACH = 78, TALL = LAYERS * BOX;
const CRATES = [];
for (let z = 0; z < LAYERS; z += 1) for (let s = 0; s <= 2 * (N - 1); s += 1) for (let a = 0; a < N; a += 1) { const b = s - a; if (b >= 0 && b < N) CRATES.push({ x: (a - b) * W, y: (a + b - (N - 1)) * H, z, tint: (a * 7 + b * 5 + z * 3) % 3 }); }

function start(canvas, get) {
  const g = canvas.getContext('2d'), calm = window.matchMedia('(prefers-reduced-motion: reduce)'), born = performance.now();
  const at = [], light = { x: 0, y: 0, on: 0 };   // at[i]: i. kutunun bırakıldığı an
  let w = 0, h = 0, mid = 0, k = 1, zoom = 1, raf = 0, last = born, pointer = null, waves = [], full = 0;
  for (let i = 0; i < Math.floor(get().pct); i += 1) at.push(-1e6);   // ekran sonradan açıldıysa dolmuş kutular yerinde durur

  const block = (lo, hi) => { const X = N * W, Y = N * H; g.beginPath(); g.moveTo(0, -hi - Y); g.lineTo(X, -hi); g.lineTo(X, -lo); g.lineTo(0, -lo + Y); g.lineTo(-X, -lo); g.lineTo(-X, -hi); g.closePath(); };
  const draw = (now) => {
    const s = (now - born) / 1000, dt = Math.min(0.05, (now - last) / 1000), still = calm.matches, ease = (v) => (still ? 1 : 1 - Math.exp(-dt * v)); last = now;
    const { pct, done } = get();
    const due = Math.min(100, Math.floor(pct)), gap = done ? 7 : Math.max(12, 55 - 3 * (due - at.length));   // yüzde sıçrarsa kutular da sıklaşır
    while (at.length < due) at.push(still ? -1e6 : Math.max(now, (at.at(-1) ?? 0) + gap));
    if (at.length === 100 && !full) full = now;

    const to = pointer || { x: Math.sin(s * 0.8) * N * W * 0.55, y: Math.cos(s * 0.55) * N * H * 0.5 - TALL / 2 }, f = ease(pointer ? 12 : 2.2);
    light.x += (to.x - light.x) * f; light.y += (to.y - light.y) * f; light.on += ((pointer ? 1 : 0.5) - light.on) * ease(5);
    waves = waves.filter((v) => now - v.at < 1200);

    g.setTransform(k, 0, 0, k, mid * k, (h / 2 + TALL * 0.42) * k); g.clearRect(-2 * w, -h, 4 * w, 2 * h);
    // Zemin çizgileri kenarlara doğru söner
    const R = 2 * Math.max(w, h), m = Math.ceil(R / (2 * W)) + N; g.beginPath();
    for (let i = -m; i <= m; i += 1) { const c = i * 2 * H + H * (N % 2 ? 1 : 0); g.moveTo(-R, c - R / 2); g.lineTo(R, c + R / 2); g.moveTo(-R, c + R / 2); g.lineTo(R, c - R / 2); }
    const fade = g.createRadialGradient(0, 0, 60, 0, 0, Math.max(w, h) * 0.6); fade.addColorStop(0, 'rgba(255,255,255,0.13)'); fade.addColorStop(1, 'rgba(255,255,255,0)'); g.strokeStyle = fade; g.lineWidth = 1; g.stroke();
    // Paletin altındaki ışık, doldukça güçlenir
    g.save(); g.scale(1, 0.5); const glow = g.createRadialGradient(0, 0, 0, 0, 0, N * W * 1.75); glow.addColorStop(0, `rgba(96,132,255,${0.2 + 0.0032 * pct})`); glow.addColorStop(1, 'rgba(96,132,255,0)'); g.fillStyle = glow; g.beginPath(); g.arc(0, 0, N * W * 1.75, 0, 7); g.fill(); g.restore();
    // Boş palet: hedef hacmin çerçevesi
    g.fillStyle = 'rgba(10,14,48,0.5)'; g.beginPath(); g.moveTo(0, -N * H); g.lineTo(N * W, 0); g.lineTo(0, N * H); g.lineTo(-N * W, 0); g.closePath(); g.fill();
    g.strokeStyle = `rgba(190,205,255,${0.34 * (1 - pct / 130)})`; g.setLineDash([5, 6]); block(0, TALL); g.stroke(); g.beginPath(); g.moveTo(-N * W, -TALL); g.lineTo(0, -TALL + N * H); g.lineTo(N * W, -TALL); g.moveTo(0, -TALL + N * H); g.lineTo(0, N * H); g.stroke(); g.setLineDash([]);

    const cheer = full && !still ? (now - full) / 1000 : -1;
    for (let i = 0; i < at.length; i += 1) {
      const c = CRATES[i], t = (now - at[i]) / 1000; if (t < 0) continue;
      const p = clamp(t / FALL), top = c.z * BOX, dx = c.x - light.x, dy = (c.y - top - light.y) * 2, near = Math.exp(-(dx * dx + dy * dy) / (2 * REACH * REACH)) * light.on;
      let ring = 0; for (const v of waves) { const age = (now - v.at) / 1000, d = Math.hypot(c.x - v.x, (c.y - top - v.y) * 2) - age * 420; ring += Math.exp(-(d * d) / 5000) * (1 - age / 1.2); }
      if (cheer >= 0) { const d = (c.y + N * H) / (2 * N * H) - cheer * 2.4; ring += Math.exp(-d * d * 14); }   // dolunca arkadan öne ışık geçer
      const open = still ? 0 : (pointer ? near * 7 : 0) + ring * 5, fresh = Math.exp(-Math.max(0, t - FALL * 0.6) * 1.9), warm = clamp(0.3 + near * 0.5 + fresh * 0.75 + ring * 0.8);
      g.save(); g.translate(c.x, c.y); g.globalAlpha = clamp(p * 5);
      crate(g, colorsAt(0.5 + c.x / (2.3 * N * W) + (top - TALL / 2) / 900, warm)[c.tint], top + open * (0.4 + c.z * 0.75) + (still ? 0 : (1 - bounce(p)) * DROP));
      g.restore();
    }
  };
  const loop = (now) => { if (w) draw(now); raf = requestAnimationFrame(loop); };
  const size = new ResizeObserver(() => {
    const r = { width: canvas.offsetWidth, height: canvas.offsetHeight }, dpr = Math.min(2, window.devicePixelRatio || 1);   // açılış animasyonu ölçüyü küçültmesin diye yerleşim boyu
    if (!r.width || !r.height) { w = 0; return; }
    // Geniş ekranda tuval bütün paneli kaplar, palet sağdaki yüzde 60'ta durur; telefonda yazının üstünde, ortadadır
    const side = canvas.parentElement.clientHeight - r.height < 8, room = side ? r.width * 0.58 : r.width;
    zoom = Math.min(1.5, room / (2 * N * W + 60), r.height / (2 * N * H + TALL + 90)); w = r.width / zoom; h = r.height / zoom; mid = (r.width - room / 2) / zoom; k = zoom * dpr;
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr); if (w) draw(performance.now());
  });
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / zoom - mid, y: (e.clientY - r.top) / zoom - h / 2 - TALL * 0.42 }; };
  const on = { pointermove: (e) => { if (!calm.matches) pointer = spot(e); }, pointerleave: () => { pointer = null; }, pointerdown: (e) => { if (!calm.matches) waves = [...waves.slice(-2), { ...spot(e), at: performance.now() }]; } };
  for (const [n, f] of Object.entries(on)) canvas.addEventListener(n, f);
  size.observe(canvas); raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); size.disconnect(); for (const [n, f] of Object.entries(on)) canvas.removeEventListener(n, f); };
}

/** `state`: { current: { pct, done } }; her karede okunur, yüzde değişince React'in yeniden çizmesi gerekmez */
export function CrateStack({ state }) {
  const ref = useRef(null);
  useEffect(() => start(ref.current, () => state.current), []);
  return <canvas ref={ref} className="ld-crates" aria-hidden="true" />;
}
