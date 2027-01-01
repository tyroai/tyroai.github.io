// Buzlu cam yayında da cam kalsın: stil küçültücü, öneksiz satırdan SONRA gelen `-webkit-backdrop-filter`i görünce
// öneksizi atıyor; Chrome ve Edge öneklisini tanımadığı için bütün cam yüzeyler yalnız yarı saydam kalıyordu.
// Eksik satır derlenmiş dosyada geri konur; geliştirme sunucusunda sorun yok.
const RULE = /\{([^{}]*-webkit-backdrop-filter:[^{}]*)\}/g
const count = (s, re) => (s.match(re) ?? []).length

export const realGlass = () => ({
  name: "tyro-real-glass",
  apply: "build",
  enforce: "post",
  generateBundle(_, bundle) {
    for (const f of Object.values(bundle)) {
      if (f.type !== "asset" || !f.fileName.endsWith(".css")) continue
      const css = String(f.source).replace(RULE, (all, body) => {
        if (/(^|[;\s])backdrop-filter:/.test(body)) return all
        return `{${body.replace(/-webkit-backdrop-filter:([^;]+)/g, "-webkit-backdrop-filter:$1;backdrop-filter:$1")}}`
      })
      const prefixed = count(css, /-webkit-backdrop-filter:/g)
      const plain = count(css, /(?<!-webkit-)backdrop-filter:/g)
      if (plain < prefixed) this.error(`${f.fileName}: ${prefixed - plain} cam yüzey öneksiz satırını yitirdi`)
      f.source = css
    }
  },
})
