// YÜKLEME YÜZDESİ: biten işler + sürmekte olanın, önceki okumaların süresine göre tahmini. Yalnız hesap; çizim yok.
// Kurallar: geri gitmez, iş bitmeden 100 demez, ERP yavaşlarsa hızını keser ama durmaz.
const KEY = 'tyrostock.pace', CAP = 0.96;
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
/** Bu iş son okumalarda kaç ms sürdü; bilinmiyorsa `guess` */
export const paceOf = (key, guess) => { const v = read()[key]; return v >= 200 && v <= 60_000 ? v : guess; };
export function learnPace(key, ms) { try { const all = read(), old = all[key]; all[key] = Math.round(old ? (old + ms) / 2 : ms); localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* depolama kapalı */ } }

/** job: { state: wait|busy|ok|fail, at: başlangıç (ms), want: beklenen süre (ms) } → 0..1 */
export function shareOf(job, now) {
  if (job.state === 'ok' || job.state === 'fail') return 1;
  if (job.state !== 'busy' || job.at == null) return 0;
  return CAP * (1 - Math.exp((-1.7 * Math.max(0, now - job.at)) / job.want));
}
/** Bütün işlerin yüzdesi (0..99): uzun süren iş payı kadar yer tutar */
export function percentOf(jobs, now) {
  const all = jobs.reduce((s, j) => s + j.want, 0);
  return all ? Math.min(99, (jobs.reduce((s, j) => s + j.want * shareOf(j, now), 0) / all) * 100) : 0;
}
/** Beklenenin iki buçuk katını aşan iş var mı: kullanıcıya ERP'nin yavaş olduğu söylenir */
export const isSlow = (jobs, now) => jobs.some((j) => j.state === 'busy' && j.at != null && now - j.at > Math.max(12_000, j.want * 2.5));
