import { useEffect, useRef } from 'react';
import { A, B, BOX, DROP, H, NEW, W, bounce, clamp, colorsAt, crate, layout, outline, shadow } from '../lib/crates';

// GİRİŞ GÖRSELİ: oynanabilir depo sahası (izometrik, tuvale çizilir). Süs amaçlıdır, gerçek veri göstermez.
// Fare: altındaki istif seçilir ve aralanır, çevresi Aurora renginde yükselir. Tıklama: yukarıdan yeni kutular iner, yeniden tıklayınca kalkar. Sürükleme: sahada gezilir.
// Kimse dokunmazken ışık kendi gezer, arada bir istife kendiliğinden kutu iner.
const VIEW = 800, PAD = 180, REACH = 124, LIFT = 12, WAVE = { hiz: 480, en: 58, omur: 1.4, boy: 11 };
const FILL = 1.05, DRAIN = 0.6, AUTO = 2.2, STAY = 5;   // saniye: inme, kalkma, kendiliğinden inme aralığı, kalma

function start(canvas) {
  const g = canvas.getContext('2d'), calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cam = { x: 0, y: 0, vx: 0, vy: 0 }, tilt = { x: 0, y: 0, tx: 0, ty: 0 }, eye = { x: 0, y: 0 };   // eye: ekrandaki merkez = saha konumu + fareyle hafif kayma
  const light = { x: 0, y: 0, on: 0 }, touched = new Map();   // touched: seçilen ya da kutu eklenen istifler
  let w = 0, h = 0, zoom = 1, k = 1, items = [], made = { x: 0, y: 0 }, waves = [], raf = 0, t0 = 0, last = 0, auto = 4;
  let pointer = null, drag = null, over = null;

  const mark = (key) => { let m = touched.get(key); if (!m) touched.set(key, m = { pick: 0, fill: 0, full: false, until: 0 }); return m; };
  const build = () => { items = layout(cam.x, cam.y, w, h, PAD); made = { x: cam.x, y: cam.y }; };
  const world = (p) => ({ x: p.x + eye.x, y: p.y + eye.y });
  /** Noktanın altındaki en öndeki istif */
  const find = (p) => {
    for (let i = items.length - 1; i >= 0; i -= 1) { const it = items[i], dx = Math.abs(p.x - it.x), dy = p.y - it.y, edge = B * (1 - dx / A); if (it.h && dx < A && dy > -it.h - edge && dy < edge) return it; }
    return null;
  };

  const draw = (now) => {
    const s = (now - t0) / 1000, dt = Math.min(0.05, (now - last) / 1000), still = calm.matches, ease = (v) => (still ? 1 : 1 - Math.exp(-dt * v)); last = now;
    if (!drag && !still) { cam.x += cam.vx * dt; cam.y += cam.vy * dt; const f = Math.exp(-dt * 3.2); cam.vx *= f; cam.vy *= f; }
    if (Math.abs(cam.x - made.x) > PAD - 40 || Math.abs(cam.y - made.y) > PAD - 40) build();
    tilt.x += (tilt.tx - tilt.x) * ease(4); tilt.y += (tilt.ty - tilt.y) * ease(4); eye.x = cam.x + tilt.x; eye.y = cam.y + tilt.y;

    // Seçim, ışık ve kendiliğinden inen kutular
    const at = pointer && world(pointer); over = at && !drag ? find(at) : null;
    canvas.style.cursor = drag?.moved ? 'grabbing' : over ? 'pointer' : 'grab';
    if (over) mark(over.key);
    const to = over || at || { x: eye.x + Math.sin(s * 0.42 + 0.6) * w * 0.33, y: eye.y + Math.sin(s * 0.67 + 2.1) * h * 0.3 }, f = ease(at ? 11 : 1.8);
    light.x += (to.x - light.x) * f; light.y += (to.y - light.y) * f; light.on += ((at ? 1 : 0.62) - light.on) * ease(5);
    if (at) auto = Math.max(auto, s + AUTO);
    else if (!still && s > auto) { auto = s + AUTO; const seen = items.filter((it) => Math.abs(it.x - eye.x) < w * 0.36 && Math.abs(it.y - eye.y) < h * 0.32 && !touched.get(it.key)?.full), it = seen[Math.floor(Math.random() * seen.length)]; if (it) Object.assign(mark(it.key), { full: true, until: s + STAY }); }
    for (const [key, m] of touched) {
      if (m.until && s > m.until) { m.full = false; m.until = 0; }
      m.pick += ((over?.key === key ? 1 : 0) - m.pick) * ease(14); m.fill = clamp(m.fill + (m.full ? dt / FILL : -dt / DRAIN));
      if (!m.full && !m.fill && m.pick < 0.01) touched.delete(key);
    }
    waves = waves.filter((v) => now - v.at < WAVE.omur * 1000);

    g.setTransform(k, 0, 0, k, (w / 2) * k, (h / 2) * k); g.clearRect(-w / 2, -h / 2, w, h);
    const m = Math.ceil((w / 2 + h) / W) + 1, p1 = (H + eye.x / 2 - eye.y) % (2 * H), p2 = (H - eye.x / 2 - eye.y) % (2 * H);
    g.beginPath(); for (let i = -m; i <= m; i += 1) { const a = i * 2 * H + p1, b = i * 2 * H + p2; g.moveTo(-w / 2, a - w / 4); g.lineTo(w / 2, a + w / 4); g.moveTo(-w / 2, b + w / 4); g.lineTo(w / 2, b - w / 4); }
    g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 1; g.stroke();
    g.translate(-eye.x, -eye.y);
    g.save(); g.translate(light.x, light.y); g.scale(1, 0.5);
    const pool = g.createRadialGradient(0, 0, 0, 0, 0, REACH * 2.4); pool.addColorStop(0, `rgba(120,150,255,${0.34 * light.on})`); pool.addColorStop(1, 'rgba(120,150,255,0)');
    g.fillStyle = pool; g.beginPath(); g.arc(0, 0, REACH * 2.4, 0, 7); g.fill(); g.restore();

    for (const it of items) {
      const sx = it.x - eye.x, sy = it.y - eye.y;
      if (Math.abs(sx) > w / 2 + W || sy < -h / 2 - H || sy > h / 2 + 170) { it.h = 0; continue; }
      const dx = it.x - light.x, dy = (it.y - light.y) * 2, near = Math.exp(-(dx * dx + dy * dy) / (2 * REACH * REACH)) * light.on, t = touched.get(it.key);
      let ring = 0;
      for (const v of waves) { const age = (now - v.at) / 1000, d = Math.hypot(it.x - v.x, (it.y - v.y) * 2) - age * WAVE.hiz; ring += Math.exp(-(d * d) / (2 * WAVE.en * WAVE.en)) * (1 - age / WAVE.omur); }
      const wait = 0.35 * clamp((sx + w / 2) / w) + 0.45 * clamp((sy + h / 2) / h) + it.r * 0.12, up = still ? 1 : clamp((s - wait) / 0.7), rise = 1 - (1 - up) ** 3;
      if (!rise) continue;
      const fill = t ? t.fill : 0, pick = t ? t.pick : 0, warm = Math.max(near * 0.95 + ring * 0.8, fill * 0.8, pick * 0.9);
      const lift = near * LIFT + ring * WAVE.boy + pick * 5, gap = near * 2 + ring * 2 + pick * 5, c = colorsAt(0.5 + sx / (w * 1.05) + sy / (h * 5), warm);
      g.save(); g.translate(it.x, it.y); g.globalAlpha = Math.min(1, rise * 1.4); shadow(g, lift);
      for (let i = 0; i < it.count; i += 1) crate(g, c[it.tints[i]], lift + i * (BOX + gap) - (1 - rise) * 60);
      it.h = lift + it.count * (BOX + gap) - gap;
      if (!fill && pick > 0.02) outline(g, lift, it.h, pick);
      g.restore();
      if (fill) for (let i = 0; i < NEW; i += 1) {   // sırayla iner, kalkarken birlikte yükselip silinir
        const p = clamp((fill * FILL - i * 0.3) / (FILL - 0.3)), z = t.full ? (1 - bounce(p)) * DROP : (1 - fill) ** 2 * DROP * 0.7, a = t.full ? clamp(p * 6) : fill;
        if (!a) continue;
        g.save(); g.translate(it.x, it.y); g.globalAlpha = a; crate(g, c[it.tints[it.count + i]], it.h + gap + z); g.restore();
        if (z < 6) it.h += BOX + gap;
      }
      if (fill && pick > 0.02) { g.save(); g.translate(it.x, it.y); outline(g, lift, it.h, pick); g.restore(); }
    }
  };
  const loop = (now) => { draw(now); raf = calm.matches || !w ? 0 : requestAnimationFrame(loop); };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } };

  const size = new ResizeObserver(() => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!r.width || !r.height) { w = 0; return; }   // telefonda yatayken görsel gizli: çizim durur
    zoom = Math.max(0.72, Math.max(r.width, r.height) / VIEW);
    w = r.width / zoom; h = r.height / zoom; k = zoom * dpr; canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    build(); if (!t0) { t0 = performance.now(); light.x = -w * 0.2; } wake();
  });
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / zoom - w / 2, y: (e.clientY - r.top) / zoom - h / 2 }; };
  const down = (e) => { if (calm.matches || e.button) return; pointer = spot(e); cam.vx = 0; cam.vy = 0; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), moved: false }; };
  const move = (e) => {
    if (calm.matches) return;
    pointer = spot(e);
    if (!drag || drag.id !== e.pointerId) return;
    const dx = (e.clientX - drag.x) / zoom, dy = (e.clientY - drag.y) / zoom, now = performance.now(), dt = Math.max(8, now - drag.at) / 1000;
    if (!drag.moved) { if (Math.hypot(dx, dy) < 6) return; drag.moved = true; canvas.setPointerCapture(e.pointerId); }
    cam.x -= dx; cam.y -= dy; const cap = (v) => Math.max(-900, Math.min(900, v)); cam.vx = cap(cam.vx * 0.6 - (dx / dt) * 0.4); cam.vy = cap(cam.vy * 0.6 - (dy / dt) * 0.4);
    Object.assign(drag, { x: e.clientX, y: e.clientY, at: now });
  };
  const up = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    if (drag.moved) { if (performance.now() - drag.at > 90) { cam.vx = 0; cam.vy = 0; } }   // durup bırakınca kaymaz
    else { const it = find(world(spot(e))); if (it) { const m = mark(it.key); m.full = !m.full; m.until = 0; if (m.full) waves = [...waves.slice(-2), { x: it.x, y: it.y, at: performance.now() + 620 }]; } }
    drag = null; if (e.pointerType !== 'mouse') pointer = null;
  };
  const leave = () => { if (!drag?.moved) { pointer = null; drag = null; } };
  const cancel = () => { pointer = null; drag = null; };
  const lean = (e) => { if (calm.matches || e.pointerType !== 'mouse') return; tilt.tx = (e.clientX / window.innerWidth - 0.5) * 26; tilt.ty = (e.clientY / window.innerHeight - 0.5) * 18; };
  const on = { pointerdown: down, pointermove: move, pointerup: up, pointerleave: leave, pointercancel: cancel };
  for (const [n, f] of Object.entries(on)) canvas.addEventListener(n, f);
  window.addEventListener('pointermove', lean, { passive: true }); calm.addEventListener('change', wake); size.observe(canvas);
  return () => { cancelAnimationFrame(raf); size.disconnect(); window.removeEventListener('pointermove', lean); calm.removeEventListener('change', wake); for (const [n, f] of Object.entries(on)) canvas.removeEventListener(n, f); };
}

export function StockYard() {
  const ref = useRef(null);
  useEffect(() => start(ref.current), []);
  return <canvas ref={ref} className="yd" aria-hidden="true" />;
}
