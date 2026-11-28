// Alt uygulamalar: her biri kaynağından (SALT OKUNUR) `apps/<kimlik>/` altına üretilir ve
// `tyroai.github.io/<kimlik>/` yolunda yayınlanır. Elle yazılanlar `demo/apps/<kimlik>/overlay` altında.
export const APPS = {
  tyroforecast: {
    title: "tyro Forecast",
    // Kaynaktan alınan yollar; gerisi (Dataverse çözümü, belgeler, iş akışları) gelmez.
    archive: ["src", "public", "index.html", "tsconfig.json", "tsconfig.app.json", "tsconfig.node.json"],
    exclude: ["public/CNAME"],
  },
  tyrostock: {
    title: "tyro Stock",
    archive: ["src", "public", "index.html"],
    exclude: ["public/CNAME"],
  },
  tyrosign: {
    title: "tyro Sign",
    archive: ["src", "public", "index.html"],
    // Grup şirketlerinin gerçek logoları gelmez; demo kurgusal şirket logolarını overlay'den verir.
    exclude: ["public/CNAME", "public/logos"],
  },
  tyrotrade: {
    title: "tyro Trade",
    archive: ["src", "public", "index.html", "tsconfig.json", "tsconfig.app.json", "tsconfig.node.json"],
    // Ekip fotoğrafları gerçek kişilerin: gelmez (demo ekibi baş harfli avatarlarla).
    exclude: ["public/CNAME", "public/images/team"],
  },
}
