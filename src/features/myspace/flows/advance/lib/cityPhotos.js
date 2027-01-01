const PHOTOS = {
  ADANA: { file: "adana", what: "Taşköprü" },
  ANKARA: { file: "ankara", what: "Anıtkabir" },
  BALIKESİR: { file: "balikesir", what: "Saat Kulesi" },
  EDİRNE: { file: "edirne", what: "Selimiye Camii" },
  GAZİANTEP: { file: "gaziantep", what: "Gaziantep Kalesi" },
  İSTANBUL: { file: "istanbul", what: "Galata Kulesi" },
  İZMİR: { file: "izmir", what: "Saat Kulesi" },
  MARDİN: { file: "mardin", what: "Zinciriye Medresesi" },
  MERSİN: { file: "mersin", what: "Kızkalesi" },
  ŞANLIURFA: { file: "sanliurfa", what: "Balıklıgöl" },
  TRABZON: { file: "trabzon", what: "Sümela Manastırı" },
}
const BASE = `${import.meta.env.BASE_URL}tyro-advance/`

export function cityPhoto(code) {
  const p = PHOTOS[code]
  return p ? { src: `${BASE}cities/${p.file}.webp`, what: p.what } : null
}
