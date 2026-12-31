const KEY = 'tyrostock.pace', CAP = 0.96;
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
export const paceOf = (key, guess) => { const v = read()[key]; return v >= 200 && v <= 60_000 ? v : guess; };
export function learnPace(key, ms) { try { const all = read(), old = all[key]; all[key] = Math.round(old ? (old + ms) / 2 : ms); localStorage.setItem(KEY, JSON.stringify(all)); } catch {   } }

export function shareOf(job, now) {
  if (job.state === 'ok' || job.state === 'fail') return 1;
  if (job.state !== 'busy' || job.at == null) return 0;
  return CAP * (1 - Math.exp((-1.7 * Math.max(0, now - job.at)) / job.want));
}
export function percentOf(jobs, now) {
  const all = jobs.reduce((s, j) => s + j.want, 0);
  return all ? Math.min(99, (jobs.reduce((s, j) => s + j.want * shareOf(j, now), 0) / all) * 100) : 0;
}
export const isSlow = (jobs, now) => jobs.some((j) => j.state === 'busy' && j.at != null && now - j.at > Math.max(12_000, j.want * 2.5));
