import { useEffect, useState } from "react"

// Subscribe to window.visualViewport so the chat composer (and any other
// keyboard-pinned element) can know the on-screen keyboard's height. iOS
// Safari does NOT shrink window.innerHeight when the keyboard opens — only
// visualViewport.height changes. Without this hook the composer ends up
// behind the keyboard.
//
// Returns `{ height, offsetTop, keyboardOffset, keyboardUp }`:
// - height: visualViewport.height (excludes keyboard)
// - offsetTop: how far the VISIBLE viewport has scrolled down inside the
//   layout viewport. iOS scrolls the layout viewport to reveal the focused
//   input when the keyboard opens, and a `position: fixed` element is laid
//   out against the LAYOUT viewport — so it stays put and ends up ABOVE the
//   visible area. A fixed panel must therefore be offset by this much, or it
//   drifts off the top of the screen together with its safe-area padding,
//   and its content is drawn under the status bar. Consumers that pin to the
//   visible viewport need `top: offsetTop` AND `height`, not height alone.
// - keyboardOffset: window.innerHeight - vv.height - vv.offsetTop
//   (positive when the keyboard is up, 0 otherwise)
// - keyboardUp: whether a software keyboard is covering part of the layout
//   viewport. Derived from `innerHeight - height`, i.e. the band that is
//   hidden — NOT from keyboardOffset, which subtracts offsetTop as well and
//   therefore shrinks toward 0 exactly when the page has scrolled the most.
//   The 100px floor keeps browser-UI jitter (a collapsing URL bar) from
//   reading as a keyboard; every iOS keyboard is far taller than that.
//
//   It matters because `env(safe-area-inset-bottom)` must be dropped while
//   the keyboard is open: that inset clears the home indicator, and the
//   keyboard is already covering the indicator. Reserving it anyway leaves a
//   dead band between the composer and the keyboard.
//
// Older WebViews lack visualViewport — we degrade silently to offsetTop=0,
// keyboardOffset=0, keyboardUp=false and height=innerHeight, so consumers can
// still render.

const KEYBOARD_MIN_PX = 100

// ⚠️ PEŞİN PİN DENENDİ VE GERİ ALINDI (2026-09-04, sahada ölçüldü).
// Fikir şuydu: bir önceki açılışta ölçülen klavye yüksekliğini hatırlayıp
// odak anında uygulamak, böylece iOS'un geç gelen olayını beklememek.
// Sahada besteciyi klavye AÇILMADAN yukarı fırlatıyordu ve kullanıcı
// yazdığını hiç göremiyordu. Sebep ölçünün kendisi: hatırlanan değer
// `innerHeight - vv.height` idi ve Safari'de bu fark klavyeyi DEĞİL,
// klavye + adres çubuğunu birden ölçüyor (klavye kapalıyken bile ~90px).
// Tahmin o kadar fazla küçültüyordu. Yeniden denenecekse hatırlanacak şey
// FARK değil, klavye açıkken ölçülen MUTLAK `vv.height` olmalı ve yalnız
// aynı tarayıcı çubuğu durumunda uygulanmalı.
function read() {
  const vv = window.visualViewport
  if (!vv) {
    return {
      height: window.innerHeight,
      offsetTop: 0,
      keyboardOffset: 0,
      keyboardUp: false,
      zoomed: false,
    }
  }
  const hidden = window.innerHeight - vv.height
  // ⚠️ YAKINLAŞTIRMA KLAVYE DEĞİLDİR. `innerHeight - vv.height` tek başına
  // klavyeye özgü bir sinyal değil: parmakla (ya da trackpad'le)
  // yakınlaştırmak da görünen alanı küçültür ve uygulama pinch-zoom'u
  // bilerek açık bırakıyor. Ölçüldü (1440×900, gerçek render): ölçek
  // sorulmadığında 200px'lik bir yakınlaştırma kabuğu 900 → 700'e
  // indiriyordu. Klavye ölçeği DEĞİŞTİRMEZ, yakınlaştırma değiştirir —
  // ayırt edici bu.
  const zoomed = (vv.scale || 1) > 1.01
  const keyboardUp = !zoomed && hidden > KEYBOARD_MIN_PX
  return {
    height: vv.height,
    // ⚠️ `offsetTop` HAM verilir. Bir tur klavye kapalıyken 0'a kıstırıldı
    // (iOS 26'nın takılı kalan 24px'i için, WebKit 297779) ve bu, iOS'un
    // klavyeyi açarken YAPTIĞI gerçek kaydırmayı da atıyordu: kaydırma
    // olayı yükseklik olayından önce geldiğinde kabuk görünen alanın
    // üstünde kalıyordu. Dar bir hatayı kapatmak için genel durumu bozmak.
    offsetTop: vv.offsetTop,
    keyboardOffset: Math.max(0, hidden - vv.offsetTop),
    keyboardUp,
    zoomed,
  }
}

// Aynı değerler için AYNI nesneyi döndürür. Kanca artık ağacın KÖKÜNDE
// (DashboardLayout) okunuyor: her `scroll`/`resize` tick'inde yeni bir nesne
// dönmek Header, Sidebar, ChatDock ve komut paletini yeniden render ediyordu —
// hem de tam pinin boyanması gereken karede.
function same(a, b) {
  return (
    a.height === b.height &&
    a.offsetTop === b.offsetTop &&
    a.keyboardOffset === b.keyboardOffset &&
    a.keyboardUp === b.keyboardUp &&
    a.zoomed === b.zoomed
  )
}

export function useVisualViewport() {
  const [state, setState] = useState(() => {
    if (typeof window === "undefined") {
      return { height: 0, offsetTop: 0, keyboardOffset: 0, keyboardUp: false, zoomed: false }
    }
    return read()
  })

  useEffect(() => {
    if (typeof window === "undefined") return
    const vv = window.visualViewport
    if (!vv) return
    function update() {
      setState((prev) => {
        const next = read()
        return same(prev, next) ? prev : next
      })
    }
    vv.addEventListener("resize", update)
    vv.addEventListener("scroll", update)
    return () => {
      vv.removeEventListener("resize", update)
      vv.removeEventListener("scroll", update)
    }
  }, [])

  return state
}
