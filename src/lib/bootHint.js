export function bootHint() {
  try {
    var path = window.location.pathname.replace(/\/+$/, "")
    if (path === "/about" || path === "/team") return "public"
    if (/[?#&]code=/.test(window.location.href)) return "app"
    if (window.localStorage.getItem("demo-signed-in") === "1") return "app"
    for (var i = 0; i < window.localStorage.length; i++) {
      var key = window.localStorage.key(i)
      if (key && /^msal\.(\d+\.)?account\.keys$/.test(key)) {
        var value = window.localStorage.getItem(key)
        if (value && value !== "[]") return "app"
      }
    }
  } catch {
  }
  return "login"
}
