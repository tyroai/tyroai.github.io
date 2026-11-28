// Demodaki AI çözümleri: her biri aynı sitede kendi yolunda ayrı bir uygulama (`apps/<kimlik>`), RM ise
// ana uygulamanın içinde. Karttan açılınca "… bağlanılıyor" geçişi oynar, sonra sayfa o yola geçer.
export const SUB_APPS = {
  tyroforecast: { title: "tyro Forecast", path: "/tyroforecast/" },
  tyrostock: { title: "tyro Stock", path: "/tyrostock/" },
  tyroproject: { title: "tyro Project", path: "/rm", internal: true },
  tyrosign: { title: "tyro Sign", path: "/tyrosign/" },
  tyrotrade: { title: "tyro Trade", path: "/tyrotrade/" },
}

export const SUB_APP_EVENT = "tyro:subapp-connect"

/** Adresin alt uygulaması (yol başı eşleşir) ya da null. */
export function subAppOf(path) {
  const p = String(path ?? "")
  return Object.values(SUB_APPS).find((a) => p === a.path || p.startsWith(a.path.replace(/\/$/, ""))) ?? null
}
