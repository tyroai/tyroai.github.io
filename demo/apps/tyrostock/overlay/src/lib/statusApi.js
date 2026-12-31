// Demo: STOK DURUMU ara servisinin tarayıcı içi karşılığı. İmza ve hata türü gerçek istemciyle aynı; ağ yok.
import { answer } from '../demoStatusData';

export class StatusError extends Error { constructor(kind, message) { super(message); this.kind = kind; } }

/** Kurgusal yanıt süreleri (ms): yükleme ekranı akıcı görünsün, kimse beklemesin */
const PACE = { sirketler: 160, rapor: 620, satici: 420, fiyat: 640, zincir: 900, seyir: 380 };
const spread = (s) => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 997; return h / 997; };

export function callStatus(op, args = {}, { signal } = {}) {
  return new Promise((ok, no) => {
    const stop = () => { clearTimeout(timer); no(new DOMException('Durduruldu', 'AbortError')); };
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', stop);
      try { ok(answer(op, args)); } catch (e) { no(new StatusError('erp', e.message)); }
    }, (PACE[op] ?? 300) * (0.7 + 0.8 * spread(args.company)));
    if (signal?.aborted) stop(); else signal?.addEventListener('abort', stop, { once: true });
  });
}
