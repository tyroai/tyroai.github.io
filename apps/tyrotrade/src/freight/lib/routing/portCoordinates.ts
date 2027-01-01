
import type { Port } from "@/freight/lib/dataverse/entities";

interface PortRecord {
  name: string;
  country: string;
  lon: number;
  lat: number;
  aliases: string[];
}

import { PORT_RECORDS } from "@/lib/fixtures/world";
export { PORT_RECORDS };

export function normalisePortKey(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .toLowerCase()
    .replace(/i̇/g, "i")
    .replace(/[ıİ]/g, "i")
    .replace(/[şŞ]/g, "s")
    .replace(/[ğĞ]/g, "g")
    .replace(/[öÖ]/g, "o")
    .replace(/[üÜ]/g, "u")
    .replace(/[çÇ]/g, "c")
    .replace(/[áàâãä]/g, "a")
    .replace(/[éèêë]/g, "e")
    .replace(/[íìîï]/g, "i")
    .replace(/[óòôõö]/g, "o")
    .replace(/[úùûü]/g, "u")
    .replace(/[ñ]/g, "n")
    .replace(/[^a-z0-9]/g, "");
}

const ALIAS_INDEX: Map<string, string> = (() => {
  const m = new Map<string, string>();
  for (const [canon, rec] of Object.entries(PORT_RECORDS)) {
    m.set(canon, canon);
    m.set(normalisePortKey(rec.name), canon);
    for (const a of rec.aliases) {
      const k = normalisePortKey(a);
      if (k) m.set(k, canon);
    }
  }
  return m;
})();

const unresolvedPorts: Set<string> = new Set();

function noteUnresolvedPort(raw: string): void {
  if (!raw) return;
  unresolvedPorts.add(raw);
}

export function lookupPort(rawName: string | null | undefined): Port | null {
  const k = normalisePortKey(rawName);
  if (!k) return null;
  let canon = ALIAS_INDEX.get(k);
  if (!canon && rawName) {
    const head = rawName.split(/[\s(,]/)[0];
    if (head) {
      const k2 = normalisePortKey(head);
      if (k2 && k2 !== k) canon = ALIAS_INDEX.get(k2);
    }
  }
  if (!canon) {
    if (rawName) noteUnresolvedPort(rawName);
    return null;
  }
  const rec = PORT_RECORDS[canon];
  return { name: rec.name, country: rec.country, lon: rec.lon, lat: rec.lat };
}

export function lookupPorts(rawName: string | null | undefined): Port[] {
  if (!rawName) return [];
  const segments = rawName
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (segments.length <= 1) {
    const p = lookupPort(rawName);
    return p ? [p] : [];
  }
  const out: Port[] = [];
  const seen = new Set<string>();
  for (const seg of segments) {
    const p = lookupPort(seg);
    if (!p) continue;
    const key = `${p.lon},${p.lat}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(p);
  }
  return out;
}

export function lookupPortWithCountry(
  rawName: string | null | undefined,
  _countryHint?: string | null
): Port | null {
  return lookupPort(rawName);
}

export function getUnresolvedPorts(): string[] {
  return [...unresolvedPorts].sort();
}

export function resetUnresolvedPorts(): void {
  unresolvedPorts.clear();
}

export function canonicalPortKey(rawName: string | null | undefined): string {
  const k = normalisePortKey(rawName);
  if (!k) return "";
  return ALIAS_INDEX.get(k) ?? "";
}
