import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react"
import { motion, AnimatePresence } from "motion/react"
import { toast } from "sonner"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowUp01Icon from "@hugeicons/core-free-icons/ArrowUp01Icon"
import Attachment01Icon from "@hugeicons/core-free-icons/Attachment01Icon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import File01Icon from "@hugeicons/core-free-icons/File01Icon"
import Maximize01Icon from "@hugeicons/core-free-icons/Maximize01Icon"
import Mic01Icon from "@hugeicons/core-free-icons/Mic01Icon"
import MicOff01Icon from "@hugeicons/core-free-icons/MicOff01Icon"
import { onFocusComposer } from "@/lib/chatBus"
import { Textarea } from "@/components/ui/textarea"
import { ComposerPlus } from "./ComposerPlus"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { ImageLightbox } from "@/components/common/ImageLightbox"
import { Button } from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { AgentSelect } from "./AgentSelect"
import { useLocale } from "@/hooks/useLocale"
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition"
import { useIsMobile } from "@/hooks/use-mobile"
import { cn } from "@/lib/utils"
import { MAX_ATTACHMENT_BYTES, MAX_IMAGE_BYTES, isCompressibleImage } from "@/lib/copilot"
import { bcp47 } from "@/lib/intl-cache"

// Referans seçici TEMBEL: sohbeti açan herkes indirmesin diye. Panelin kendisi
// de içindeki ticaret sekmelerini ayrıca tembel yüklüyor.
const ReferencePicker = lazy(() => import("./ReferencePicker"))

/** Sorgu bu uzunluğu aşarsa kullanıcı referans seçmiyor, cümle yazıyor. */
const MAX_REF_QUERY = 32

/** Textarea'nın imleç konumu; alan yoksa metnin sonu. */
function caretOf(ta, value) {
  return ta?.selectionStart ?? value.length
}

/**
 * One row in the attachments tray.
 *
 * For an image the whole label is a button: the chip is small and near the
 * bottom edge of the window, so the click target should be the entire thing
 * rather than the 24px thumbnail. Hover gives a peek, click opens the full
 * view — the user asked for either and they compose: the peek costs nothing and
 * answers "which image is this?", the full view answers "what does it say?".
 *
 * A native file drag cannot open the peek, because the OS dispatches drag
 * events instead of pointer events while a drag is in flight — so there is no
 * hover card lingering under the drop overlay to suppress.
 *
 * Non-image files keep the old inert chip: there is nothing to preview, and a
 * button that does nothing is worse than no button.
 */
function AttachmentChip({ att, onPreview, onRemove, onPreviewBroken }) {
  const { t } = useLocale()
  const label = (
    <>
      {/* A pasted screenshot is named image-<timestamp>.png, and three of them
          truncate to the same string — the thumbnail is the only thing that
          tells them apart. */}
      {att.previewUrl ? (
        <img
          src={att.previewUrl}
          alt=""
          // A previewUrl is minted for anything with an image/* type, but
          // HEIC and AVIF — what a Mac hands over from Photos — do not decode
          // in Chrome or Firefox. Without this the chip showed an empty 24px
          // hole and the viewer opened on nothing. The failure demotes the
          // attachment to a plain file chip, which is the honest rendering.
          onError={onPreviewBroken}
          className="size-6 shrink-0 rounded-md border border-border/60 object-cover"
        />
      ) : (
        <HugeiconsIcon icon={File01Icon} className="size-3.5 shrink-0 text-brand-deep" strokeWidth={1.6} />
      )}
      <span className="max-w-[10rem] truncate font-medium" title={att.name}>
        {att.name}
      </span>
      <span className="tabular-nums text-muted-foreground">{formatFileSize(att.size)}</span>
    </>
  )

  return (
    <div className="group inline-flex max-w-full items-center rounded-lg border border-border bg-card pr-1 text-xs">
      {onPreview ? (
        <HoverCard openDelay={280} closeDelay={60}>
          <HoverCardTrigger asChild>
            <button
              type="button"
              // Radix restores focus to whatever was focused when the dialog
              // opened, and macOS does not focus a button on click — so
              // without this, closing the viewer dropped the user at the top
              // of the document instead of back on the chip.
              onClick={(e) => {
                e.currentTarget.focus()
                onPreview()
              }}
              aria-haspopup="dialog"
              aria-label={`${t("chat.attach.preview")} — ${att.name}`}
              className="flex min-w-0 items-center gap-2 rounded-l-lg py-1 pl-2 pr-1.5 transition hover:bg-accent/60 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
            >
              {label}
            </button>
          </HoverCardTrigger>
          {/* Above the chip, never below: the composer is pinned to the bottom
              of the window, so a card on the bottom side would be pushed back
              over its own trigger by collision handling. */}
          <HoverCardContent side="top" align="start" sideOffset={10} className="w-auto max-w-[20rem] p-2">
            <img
              src={att.previewUrl}
              alt=""
              className="max-h-[13.75rem] max-w-[18.75rem] rounded-lg object-contain"
            />
            <p className="mt-1.5 flex items-center gap-1.5 px-0.5 text-[0.6875rem] text-muted-foreground">
              <HugeiconsIcon icon={Maximize01Icon} className="size-3 shrink-0" strokeWidth={2} />
              {t("chat.attach.enlarge")}
            </p>
          </HoverCardContent>
        </HoverCard>
      ) : (
        <div className="flex min-w-0 items-center gap-2 py-1 pl-2 pr-1.5">{label}</div>
      )}
      <button
        type="button"
        onClick={onRemove}
        aria-label={t("chat.attach.remove")}
        className="grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
      >
        <HugeiconsIcon icon={Cancel01Icon} className="size-3" strokeWidth={2} />
      </button>
    </div>
  )
}

function revokePreview(att) {
  if (att?.previewUrl) URL.revokeObjectURL(att.previewUrl)
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

export function ChatComposer({
  value,
  onChange,
  onSend,
  agent,
  agentName,
  onAgentChange,
  onMicToggle,
  onOpenPromptLab,
  promptLabOpen,
  disabled,
  className,
}) {
  const { t, locale } = useLocale()
  // Composer her yerde tek satır başlar; büyüme mobilde 2, masaüstünde 6
  // satırla sınırlı (geniş ekranda daha uzun mesaj görünür kalsın).
  const isMobile = useIsMobile()
  const taRef = useRef(null)
  const fileInputRef = useRef(null)
  const [attachments, setAttachments] = useState([])
  const [dragging, setDragging] = useState(false)
  // The picture being previewed, addressed by attachment id — see ImageLightbox
  // for why an index would be the wrong handle.
  const [viewerId, setViewerId] = useState(null)
  // Ids whose thumbnail failed to decode. Held here rather than in the chip so
  // the tray and the viewer's list agree on what counts as an image.
  const [brokenPreviews, setBrokenPreviews] = useState(() => new Set())

  // Bildirimdeki "Yanıtla" düğmesi buraya iner: kullanıcı okumak için değil
  // yazmak için döndü, imleç hazır beklesin. Textarea ref'i bu bileşenin
  // içinde yaşadığı için dışarıdan prop yerine olayla isteniyor.
  useEffect(() => {
    return onFocusComposer((e) => {
      const ta = taRef.current
      if (!ta) return
      ta.focus()
      // Hazır istem yazıldıysa ilk yer tutucu SEÇİLİ gelir: kullanıcı
      // "[proje no]"yu silmek zorunda kalmadan üzerine yazar.
      const hit = e?.detail?.selectPlaceholder ? ta.value.match(/\[[^\]]+\]/) : null
      const start = hit ? hit.index : ta.value.length
      const end = hit ? hit.index + hit[0].length : ta.value.length
      try {
        ta.setSelectionRange(start, end)
      } catch {
        // number/date gibi seçim desteklemeyen tiplerde atlanır
      }
    })
  }, [])

  // Mirror controlled value into a ref so dictate's onResult can read the
  // latest text without forcing the recognizer to re-create on each keystroke.
  const valueRef = useRef(value)
  useEffect(() => {
    valueRef.current = value
  }, [value])

  const unsupportedToastShownRef = useRef(false)

  // Web Speech API wrapper. The hook never mutates `value` — it only fires
  // callbacks; we own the textarea state and append finalized chunks here.
  const speech = useSpeechRecognition({
    lang: bcp47(locale),
    continuous: true,
    interimResults: true,
    onResult: ({ final, isFinal }) => {
      if (!isFinal || !final) return
      const prev = valueRef.current ?? ""
      const sep = prev.length === 0 || /\s$/.test(prev) ? "" : " "
      const next = prev + sep + final
      onChange?.(next)
      // Restore caret to end so further typing appends naturally. Skip on
      // touch — re-focusing fights the iOS soft-keyboard composition.
      if (typeof window !== "undefined" && window.matchMedia?.("(pointer: fine)").matches) {
        requestAnimationFrame(() => {
          const ta = taRef.current
          if (!ta) return
          ta.focus()
          ta.setSelectionRange(next.length, next.length)
        })
      }
    },
    onError: (code) => {
      // user-initiated stop → silent
      if (code === "aborted") return
      const keyMap = {
        "not-allowed": "chat.mic.error.permission",
        "no-speech": "chat.mic.error.noSpeech",
        "audio-capture": "chat.mic.error.noMic",
        network: "chat.mic.error.network",
        "language-not-supported": "chat.mic.error.lang",
        "not-supported": "chat.mic.error.unsupported",
      }
      const key = keyMap[code] || "chat.mic.error.unknown"
      // no-speech is informational — natural pauses; everything else is error-level.
      if (code === "no-speech") toast(t(key))
      else toast.error(t(key))
    },
  })

  // ---------- Referans seçici ("/") ----------
  // Açıkken `{ slashAt }` tutar: sorgu, o "/" ile imleç arasındaki metindir.
  // Sorguyu ayrı bir state'te tutmak yerine değerden türetmek, dikte ve
  // yapıştırma gibi metni dışarıdan değiştiren yolların da doğru çalışmasını
  // sağlıyor.
  const [refAt, setRefAt] = useState(null)
  const pickerRef = useRef(null)
  // Kapatılan "/" işaretinin yeri. Escape ya da dışarı tıklama menüyü
  // kapattığında imleç hâlâ o "/"nin hemen sağında duruyor; bu iz olmadan
  // bir sonraki tuş bırakma olayı menüyü ANINDA geri açıyordu, yani Escape
  // hiçbir işe yaramıyordu.
  const dismissedRef = useRef(null)
  // Düğmeyle mi açıldı, "/" yazılarak mı? Odağın nereye gideceğini bu belirler.
  const [refFromButton, setRefFromButton] = useState(false)
  // Panelde ok tuşlarıyla gezilen satırın id'si — ekran okuyucuya
  // `aria-activedescendant` ile duyurulur. Odak textarea'da kaldığı için
  // satırın kendisi odak almıyor ve bu bağ olmadan seçim hiç okunmuyordu.
  const [activeOption, setActiveOption] = useState(null)
  // Ekleme sonrası imlecin gideceği yer. Textarea tam kontrollü olduğu için
  // konum ancak yeni değer DOM'a işlendikten sonra uygulanabilir.
  const caretRef = useRef(null)

  // Sorgu DURUMDA tutulur, render sırasında imleçten okunmaz: imleç ok tuşu
  // ya da tıklamayla taşındığında React yeniden çizmiyor ve panel eski
  // listeyi göstermeye devam ediyordu — Enter da o eski aralığı siliyordu.
  const [refQuery, setRefQuery] = useState("")
  const pickerOpen = refAt != null && !speech.isListening

  useLayoutEffect(() => {
    const pos = caretRef.current
    if (pos == null) return
    caretRef.current = null
    const ta = taRef.current
    if (!ta) return
    ta.focus()
    try {
      ta.setSelectionRange(pos, pos)
    } catch {
      /* seçim desteklemeyen tipler */
    }
  }, [value])

  /**
   * "/" yazıldı mı, sorgu hâlâ geçerli mi?
   *
   * Tetik SADECE satır başında ya da boşluktan sonra: bu muhafız olmadan
   * "21/08", "3/4", "c/o", yapıştırılan URL ve dosya yolu sürekli pencere
   * açardı. Kapanma da aynı ölçüde önemli — kullanıcı gerçekten bölü işareti
   * yazıyor olabilir.
   */
  function syncPicker(text, caret) {
    if (disabled || speech.isListening) return closePicker(false)
    // Kapatılan "/" hâlâ yerinde mi? Metin değişip o konumdaki karakter
    // başkalaştıysa iz ÖLÜR. Bu olmadan bir kez kapatılan konum kalıcı
    // olarak ölüyordu: mesaj gönderilip besteci boşalınca kullanıcının
    // yazdığı yeni "/" de aynı konumda kalıyor ve menü bir daha açılmıyordu.
    if (dismissedRef.current != null && text[dismissedRef.current] !== "/") {
      dismissedRef.current = null
    }
    if (refAt == null) {
      const prev = text[caret - 1]
      if (prev !== "/") return
      if (dismissedRef.current === caret - 1) return
      const before = text[caret - 2]
      if (before !== undefined && !/\s/.test(before)) return
      dismissedRef.current = null
      setRefFromButton(false)
      setRefQuery("")
      return setRefAt(caret - 1)
    }
    if (text[refAt] !== "/" || caret <= refAt) return closePicker(false)
    const q = text.slice(refAt + 1, caret)
    if (q.includes("\n") || q.length > MAX_REF_QUERY) return closePicker(false)
    if (q === " ") return closePicker(false)
    setRefQuery(q)
  }

  /**
   * Menüyü kapatır.
   *
   * `dismiss` ile aynı "/" üzerinde geri açılması engellenir.
   *
   * Düğmenin YAZDIĞI "/" burada geri alınır. Aksi halde her kapanış metinde
   * bir bölü işareti bırakıyordu ve düğmeye üst üste basan kullanıcı
   * "/ / /" biriktiriyordu: dışarı tıklama `pointerdown`'da kapatıyor, ardından
   * gelen `click` yeni bir "/" yazıyor ve öncekini kimse toplamıyordu.
   * Kullanıcının KENDİ yazdığı "/" korunur — o bilerek yazılmış bir karakter.
   */
  function closePicker(dismiss = true) {
    const at = refAt
    const undoSlash = refFromButton && refQuery === "" && at != null && value[at] === "/"
    if (dismiss && at != null && !undoSlash) dismissedRef.current = at
    setRefAt(null)
    setRefQuery("")
    if (undoSlash) {
      caretRef.current = at
      dismissedRef.current = null
      onChange?.(value.slice(0, at) + value.slice(at + 1))
    }
    // Odak panelin arama kutusuna geçmiş olabilir; kapanınca kullanıcı
    // cümlesini yazmaya devam etmek istiyor, besteci onu beklemeli.
    // Yalnızca odak PANELİN İÇİNDEYSE geri alınır: dışarı tıklayan kullanıcı
    // başka bir alana geçmiş olabilir ve odağı ondan çalmak kabalık olurdu.
    if (document.activeElement?.closest?.("[data-ref-layer]")) taRef.current?.focus()
  }

  function insertReference(row) {
    if (refAt == null) return
    // Silinecek aralık: "/" + o an panelin süzdüğü sorgu. İmleçten okumak,
    // odak panelin arama kutusundayken yanlış yeri siliyordu.
    const end = refAt + 1 + refQuery.length
    const head = value.slice(0, refAt)
    const tail = value.slice(end)
    const glue = head && !/\s$/.test(head) ? " " : ""
    const text = `${glue}${row.token} `
    caretRef.current = (head + text).length
    dismissedRef.current = null
    onChange?.(head + text + tail)
    setRefAt(null)
  }


  function handleMicClick() {
    // Dikte metni `value`ya parça parça ekliyor: seçici yalnızca GİZLENSEYDİ
    // (türetilmiş `pickerOpen`) dikte bitince eski "/" konumuyla geri açılır
    // ve söylenen cümlenin tamamı sorgu sanılırdı. Burada gerçekten kapanır.
    closePicker()
    if (!speech.isSupported) {
      if (!unsupportedToastShownRef.current) {
        toast.error(t("chat.mic.error.unsupported"))
        unsupportedToastShownRef.current = true
      }
      return
    }
    // Tell the parent what the NEXT listening state is, synchronously, so
    // it can flip the orb (or any other UI) without subscribing to the
    // recognizer's onstart/onend events. Engine async start is fine — the
    // parent gets a clean boolean to mirror.
    const nextListening = !speech.isListening
    if (nextListening) speech.start()
    else speech.stop()
    onMicToggle?.(nextListening)
  }

  // Abort recognition if the composer becomes disabled (orb thinking)
  // so a late final doesn't land in a textarea the user can't see.
  useEffect(() => {
    if (disabled && speech.isListening) speech.abort()
  }, [disabled, speech])

  // auto-resize
  //
  // Observes the element, not just `value`. The chat mounts while the dock is
  // closed — a zero-width box, where even an empty textarea reports a
  // scrollHeight past the cap — so a value-only effect measured once, latched
  // the 6-line maximum, and never corrected itself when the panel opened. That
  // is why the docked composer was 222px tall with nothing typed in it.
  // Re-measuring on resize also covers dragging the dock wider or narrower.
  useEffect(() => {
    const el = taRef.current
    if (!el) return
    const max = (isMobile ? 2 : 6) * 24 // ~6 lines of 24px line-height (2 on mobile)
    function fit() {
      // Zero width can't be measured meaningfully; keeping the last good
      // height beats writing a garbage one.
      if (!el.clientWidth) return
      el.style.height = "auto"
      el.style.height = Math.min(el.scrollHeight, max) + "px"
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [value, isMobile])

  // Focus on mount, but ONLY on hover-capable pointer devices. On mobile,
  // programmatic focus pops the soft keyboard (Android) or jumps the
  // viewport (iOS) the moment the user lands on the page — both ruin the
  // welcome experience. The user can always tap to focus.
  useEffect(() => {
    if (typeof window === "undefined") return
    const isTouch = "ontouchstart" in window || !window.matchMedia("(pointer: fine)").matches
    if (!isTouch) taRef.current?.focus()
  }, [])


  function handleKeyDown(e) {
    // IME muhafızı: Japonca/Çince/Korece aday penceresi açıkken Enter adayı
    // ONAYLAR, satır seçmez ve mesajı göndermez. Kodda bu kontrol hiç yoktu.
    if (e.nativeEvent?.isComposing || e.keyCode === 229) return

    if (pickerOpen) {
      // Komut paleti kabarcık fazında dinleniyor: seçici açıkken mod+k'yi
      // yutmazsak palet sohbetin üstüne açılır.
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        // stopPropagation komut paletini susturuyor ama tuş tarayıcıya
        // iniyordu: Chrome/Firefox'ta odak adres/arama çubuğuna sıçrıyor ve
        // kullanıcı yazdığı cümleyi kaybediyordu.
        e.preventDefault()
        e.stopPropagation()
        return
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault()
        pickerRef.current?.move(e.key === "ArrowDown" ? 1 : -1)
        return
      }
      // Sekme geçişi Alt + ← →; çıplak oklar imlecin ve satır gezinmesinin.
      if (e.altKey && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        e.preventDefault()
        if (e.key === "ArrowRight") pickerRef.current?.nextTab()
        else pickerRef.current?.prevTab()
        return
      }
      // Shift+Enter SATIR ATLAR: seçici açık diye kullanıcının alt satıra
      // geçme niyetini çalmak, mesajı yazarken en can sıkıcı sürpriz olurdu.
      if (e.key === "Enter" && e.shiftKey) {
        closePicker()
        return
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault()
        // Seçilecek satır yoksa menü kapanır ve tuş bir sonraki basışta
        // normal işini yapar — yarım cümle GÖNDERİLMEZ.
        if (!pickerRef.current?.pick()) closePicker()
        return
      }
      if (e.key === "Escape") {
        e.preventDefault()
        // Sohbet dock'u Escape'i window'da dinliyor: durdurulmazsa tek basış
        // TÜM paneli kapatırdı.
        e.stopPropagation()
        closePicker()
        return
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      if (!disabled && (value.trim() || attachments.length > 0)) {
        handleSendClick()
      }
      return
    }
    // Hazır istemlerin `[köşeli parantez]` alanları arasında Tab ile gezinme.
    // Metinde alan KALDIĞI sürece Tab sıradakini seçer; alan yoksa Tab kendi
    // işini yapar (odak dışarı çıkar), yani klavyeyle gezinen kullanıcı
    // besteciye kilitlenmez.
    if (e.key === "Tab" && !e.altKey && !e.metaKey && !e.ctrlKey) {
      const ta = taRef.current
      if (!ta) return
      const fields = [...ta.value.matchAll(/\[[^\]\n]{1,40}\]/g)]
      if (fields.length === 0) return
      e.preventDefault()
      const caret = ta.selectionStart ?? 0
      const next = e.shiftKey
        ? ([...fields].reverse().find((m) => m.index < caret) ?? fields[fields.length - 1])
        : (fields.find((m) => m.index >= caret + 1) ?? fields[0])
      try {
        ta.setSelectionRange(next.index, next.index + next[0].length)
      } catch {
        /* seçim desteklemeyen tipler */
      }
    }
  }

  function handleSendClick() {
    setRefAt(null)
    // Drop any in-flight dictate interim — a delayed final after the
    // textarea has been cleared by the parent would otherwise land in
    // the fresh empty composer.
    if (speech.isListening) speech.abort()
    // Seçilen dosyaları parent'a teslim et — gönderim/base64 dönüşümü orada
    // (ChatScreen) yapılır. Tray'i hemen temizliyoruz.
    onSend?.(attachments)
    // The parent reads File objects, not the preview URLs, so these are dead
    // the moment the tray clears.
    attachments.forEach(revokePreview)
    setAttachments([])
  }

  // ---------- Attachments ----------
  // Kept in a ref as well as state so the unmount sweep below sees the final
  // list — a cleanup that closes over state would revoke a stale snapshot.
  const liveAttachments = useRef(attachments)
  useEffect(() => {
    liveAttachments.current = attachments
  }, [attachments])
  useEffect(() => () => liveAttachments.current.forEach(revokePreview), [])

  function openFilePicker() {
    fileInputRef.current?.click()
  }

  /**
   * The single intake for every way a file can arrive — the paperclip, a
   * paste, a drop. It used to live inside the picker's change handler, which
   * is why pasting a screenshot did nothing at all: the only door into the
   * tray was an <input type="file">.
   */
  function addFiles(picked) {
    if (!picked || picked.length === 0) return
    // Dosyalar activity'ye inline base64 olarak gömülür. Görseller gönderimden
    // önce otomatik küçültülür (bkz. compressImageFile) — o yüzden ham tavanları
    // yüksek (MAX_IMAGE_BYTES). Görsel-olmayan dosyalar sıkıştırılamaz, daha düşük
    // tavana (MAX_ATTACHMENT_BYTES) takılır. Aşan dosyayı ele ve bildir.
    const accepted = picked.filter((file) => {
      const cap = isCompressibleImage(file) ? MAX_IMAGE_BYTES : MAX_ATTACHMENT_BYTES
      if (file.size > cap) {
        toast.error(
          t("chat.attach.tooLarge")
            .replace("{name}", file.name)
            .replace("{size}", formatFileSize(cap)),
        )
        return false
      }
      return true
    })
    if (accepted.length > 0) {
      setAttachments((prev) => [
        ...prev,
        ...accepted.map((file) => ({
          id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`,
          file,
          name: file.name,
          size: file.size,
          type: file.type,
          // Revoked on removal and on unmount; an object URL pins the whole
          // blob in memory until it is.
          previewUrl: file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
        })),
      ])
    }
  }

  function handleFiles(e) {
    addFiles(Array.from(e.target.files || []))
    e.target.value = ""
  }

  /**
   * Paste an image straight into the conversation.
   *
   * A screenshot on the clipboard arrives as a File in `clipboardData.files`,
   * named "image.png" by the browser — every paste would otherwise produce a
   * tray full of identically-named rows, so each gets a timestamp.
   *
   * `preventDefault` fires ONLY when files were actually taken. Copying from a
   * web page puts both HTML and an image on the clipboard, and a blanket
   * preventDefault there would swallow the text the user meant to paste.
   */
  function handlePaste(e) {
    const files = Array.from(e.clipboardData?.files ?? [])
    if (files.length === 0) return
    // The preview covers the composer, so a row added now would be a silent
    // nothing — the same failure this whole path exists to fix. Guarded here
    // rather than in the window listener so it holds whichever way the event
    // arrives.
    if (viewerOpenRef.current) return
    const stamped = files.map((file) => {
      if (!isCompressibleImage(file)) return file
      const ext = (file.type.split("/")[1] || "png").replace("jpeg", "jpg")
      // Time only, no date: the tray truncates long names to a prefix, and a
      // full timestamp pushed the extension off the end of every chip. These
      // live for seconds, so HHMMSS separates them fine.
      const now = new Date()
      const label = [now.getHours(), now.getMinutes(), now.getSeconds()]
        .map((n) => String(n).padStart(2, "0"))
        .join("")
      // A new File rather than a rename: File.name is read-only.
      return new File([file], `${t("chat.attach.pastedImage")}-${label}.${ext}`, {
        type: file.type,
        lastModified: file.lastModified,
      })
    })
    e.preventDefault()
    addFiles(stamped)
  }

  /**
   * Cmd+V from anywhere on the chat surface, not only inside the text box.
   *
   * Copying a picture in Excel, Finder or a browser leaves the focus wherever
   * the user last clicked, so a handler bound to the textarea alone silently
   * does nothing — which is exactly how this looked before: paste appeared
   * broken. The window listener is deliberately narrow: it acts only when the
   * clipboard actually carries files, never when another field is focused, and
   * never when the composer is off screen (one ChatScreen stays mounted for
   * the whole session, so a closed dock must not quietly eat the image).
   */
  const rootRef = useRef(null)
  // Read by the window paste listener, which is registered once and must not
  // close over a stale viewer state.
  const viewerOpenRef = useRef(false)
  useEffect(() => {
    viewerOpenRef.current = viewerId != null
  }, [viewerId])
  const pasteRef = useRef(handlePaste)
  useEffect(() => {
    pasteRef.current = handlePaste
  })
  useEffect(() => {
    function onWindowPaste(e) {
      if (!e.clipboardData?.files?.length) return
      // The textarea's own handler already ran; this is the same event bubbling.
      if (e.target === taRef.current) return
      const el = document.activeElement
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable))
        return
      const root = rootRef.current
      if (!root) return
      // checkVisibility covers display:none, visibility:hidden and empty
      // subtrees in one call; the rect fallback stands in for older engines.
      // offsetParent is NOT usable here — the dock is position:fixed, where it
      // is null even while perfectly visible.
      const shown = root.checkVisibility
        ? root.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
        : root.getBoundingClientRect().height > 0
      if (!shown) return
      pasteRef.current(e)
    }
    window.addEventListener("paste", onWindowPaste)
    return () => window.removeEventListener("paste", onWindowPaste)
  }, [])

  // Drop counter, not a boolean: dragging across a child element fires
  // dragleave on the parent, and a boolean would flicker the overlay off
  // halfway through the drag.
  const dragDepth = useRef(0)

  function handleDragEnter(e) {
    if (!e.dataTransfer?.types?.includes("Files")) return
    e.preventDefault()
    dragDepth.current += 1
    setDragging(true)
  }

  function handleDragOver(e) {
    if (!e.dataTransfer?.types?.includes("Files")) return
    e.preventDefault()
    e.dataTransfer.dropEffect = "copy"
  }

  function handleDragLeave() {
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragging(false)
  }

  function handleDrop(e) {
    if (!e.dataTransfer?.types?.includes("Files")) return
    e.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    addFiles(Array.from(e.dataTransfer.files || []))
  }

  function removeAttachment(id) {
    setAttachments((prev) => {
      prev.filter((a) => a.id === id).forEach(revokePreview)
      return prev.filter((a) => a.id !== id)
    })
  }

  const hasContent = value.trim().length > 0 || attachments.length > 0
  // Only images, in tray order: the viewer's arrow keys step between pictures,
  // and a PDF in the middle of that sequence would be a dead frame.
  const imageAttachments = attachments
    .filter((a) => a.previewUrl && !brokenPreviews.has(a.id))
    .map((a) => ({ id: a.id, url: a.previewUrl, name: a.name, meta: formatFileSize(a.size) }))

  // "+" menüsündeki referans: açıksa KAPATIR (ikinci seçim metne bir "/" daha yazıyordu); düğmenin
  // yazdığı "/" boş sorguyla kapanırken geri alınır. Gerekiyorsa önüne boşluk konur (tetik kuralı).
  const toggleRef = () => {
    if (pickerOpen) {
      closePicker()
      return
    }
    const caret = caretOf(taRef.current, value)
    const head = value.slice(0, caret)
    const glue = head && !/\s$/.test(head) ? " " : ""
    caretRef.current = head.length + glue.length + 1
    dismissedRef.current = null
    setRefFromButton(true)
    setRefQuery("")
    onChange?.(`${head}${glue}/${value.slice(caret)}`)
    setRefAt(head.length + glue.length)
  }
  // Laboratuvar açılmadan referans seçici kapanır: ikisi üst üste binince Escape belirsiz kalıyordu.
  const openLab = () => {
    closePicker()
    onOpenPromptLab?.()
  }

  return (
    // OUTER beam host. Must NOT have overflow:hidden — the beam's
    // ::before sits at inset:-2px (OUTSIDE the inner border), so any
    // overflow clip here would slice it off. The outer wrapper is also
    // where the brand-halo box-shadow lives.
    <div
      ref={rootRef}
      className={cn("composer-beam relative w-full rounded-2xl", className)}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Drop target covers the whole composer, not just the text area: the
          paperclip and the tray are part of the same affordance, and a drop
          that lands two pixels off should not be a miss.
          pointer-events-none so it never intercepts the drop it announces. */}
      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-2xl bg-brand/10 backdrop-blur-[2px]">
          {/* Ring inset by a few pixels rather than drawn on the composer's own
              edge — flush against the border it reads as a rendering glitch. */}
          <span className="absolute inset-[0.1875rem] rounded-[0.875rem] border-2 border-dashed border-brand/55" />
          {/* card/foreground, not brand-soft/brand-deep: the brand pair is a
              light-theme duo, and in dark it put navy text on a near-black
              pill. The paired tokens are legible in both themes by
              definition, and the brand colour stays on the icon. */}
          <span className="relative flex items-center gap-2 rounded-full border border-brand/30 bg-card px-3.5 py-1.5 text-[0.78125rem] font-semibold text-foreground shadow-sm">
            <HugeiconsIcon icon={Attachment01Icon} className="size-4 text-brand" strokeWidth={2} />
            {t("chat.attach.dropHere")}
          </span>
        </div>
      )}
      {/* Portalled to <body> by Radix, so it clears the composer's own
          overflow:hidden and the dock's stacking context alike. */}
      <ImageLightbox
        items={imageAttachments}
        activeId={viewerId}
        onActiveIdChange={setViewerId}
        onClose={() => setViewerId(null)}
      />
      {/* Referans seçici — o da portalda: iç kabuk overflow'u kesiyor ve dış
          kabuğa taşma verilemiyor (composer-beam çerçevesi iki piksel
          dışarıda). Suspense yedeği YOK: parça inene kadar hiçbir şey
          çizilmemesi, bir kare boyunca boş bir kutu göstermekten iyi. */}
      {pickerOpen && (
        <Suspense fallback={null}>
          <ReferencePicker
            ref={pickerRef}
            anchorRef={rootRef}
            agentName={agentName}
            query={refQuery}
            onPick={insertReference}
            autoFocusSearch={refFromButton}
            onActiveOptionChange={setActiveOption}
            onClose={() => closePicker()}
          />
        </Suspense>
      )}
      {/* INNER chrome — keeps overflow:hidden so the rich-text toolbar
          and attachments tray AnimatePresence height tweens don't jut
          out of the rounded corners. */}
      <div
        className="w-full overflow-hidden rounded-2xl border border-border bg-card shadow-sm"
      >
{/* Attachments preview */}
      <AnimatePresence initial={false}>
        {attachments.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-b border-border/60 bg-muted/20"
          >
            <div className="flex flex-wrap gap-2 px-4 py-2.5 sm:px-6">
              {attachments.map((att) => (
                <AttachmentChip
                  key={att.id}
                  att={brokenPreviews.has(att.id) ? { ...att, previewUrl: null } : att}
                  onPreview={
                    att.previewUrl && !brokenPreviews.has(att.id)
                      ? () => setViewerId(att.id)
                      : undefined
                  }
                  onPreviewBroken={() =>
                    setBrokenPreviews((prev) => new Set(prev).add(att.id))
                  }
                  onRemove={() => removeAttachment(att.id)}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Textarea + live interim overlay. The overlay is aria-hidden,
          pointer-events-none, absolutely positioned over the textarea
          region with matching typography + padding. It uses an invisible
          spacer the width/height of the committed `value` to push the
          interim text to exactly where the caret sits, so words "solidify"
          in place on isFinal. Writing interim into the textarea directly
          would reset selection on every event and break Android IME. */}
      <div className="relative px-4 pt-3 sm:px-6 sm:pt-4 @max-3xl/chat:px-3.5 @max-3xl/chat:pt-2.5">
        <Textarea
          ref={taRef}
          value={value}
          onChange={(e) => {
            onChange?.(e.target.value)
            syncPicker(e.target.value, e.target.selectionStart ?? e.target.value.length)
          }}
          // İmleç tuş ya da tıklamayla da taşınıyor: seçici açıkken sorgu
          // aralığından çıkan imleç menüyü kapatmalı.
          onKeyUp={(e) => syncPicker(e.target.value, e.target.selectionStart ?? 0)}
          onClick={(e) => syncPicker(e.target.value, e.target.selectionStart ?? 0)}
          onKeyDown={handleKeyDown}
          onPaste={handlePaste}
          placeholder={
            // While listening: show a dedicated hint UNTIL the interim
            // overlay starts rendering words, then clear it so the
            // overlay's transcript has the field to itself (the muted
            // placeholder + muted interim were clashing).
            speech.isListening
              ? speech.interim
                ? ""
                : t("chat.mic.listeningPlaceholder")
              : t("chat.placeholder")
          }
          rows={1}
          inputMode="text"
          enterKeyHint="send"
          autoCapitalize="sentences"
          autoCorrect="on"
          spellCheck
          aria-multiline="true"
          aria-label={t("chat.placeholder")}
          // Roller YALNIZCA seçici açıkken: `role="combobox"` kalıcı
          // olduğunda `aria-multiline` düşüyor ve ekran okuyucu sıradan bir
          // sohbet kutusunu "combobox, collapsed" diye okuyordu.
          role={pickerOpen ? "combobox" : undefined}
          aria-expanded={pickerOpen ? true : undefined}
          aria-controls={pickerOpen ? "ref-list" : undefined}
          aria-activedescendant={pickerOpen ? (activeOption ?? undefined) : undefined}
          className="composer-input relative z-[1] min-h-[1.5rem] resize-none border-0 bg-transparent dark:bg-transparent px-0 py-0 text-[1rem] sm:text-base leading-6 shadow-none focus-visible:ring-0 focus-visible:border-0"
        />
        {speech.isListening && speech.interim && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-3 select-none whitespace-pre-wrap break-words text-[1rem] leading-6 text-foreground/55 sm:inset-x-6 sm:top-4 sm:text-base @max-3xl/chat:inset-x-3.5 @max-3xl/chat:top-2.5"
          >
            <span className="invisible">
              {value ? value + (/\s$/.test(value) ? "" : " ") : ""}
            </span>
            <span>{speech.interim}</span>
          </div>
        )}
      </div>

      {/* Bottom row */}
      <div className="flex items-center justify-between gap-2 py-2 pe-3 ps-4 sm:py-2.5 sm:pe-5 sm:ps-6 @max-3xl/chat:py-1.5 @max-3xl/chat:pe-2.5 @max-3xl/chat:ps-3.5">
        {/* Dosya · referans · Öneri Laboratuvarı tek "+" menüsünde (tyroAI ile aynı): alt satır sade,
            ajan seçici adıyla görünür. */}
        <ComposerPlus
          onAttach={openFilePicker}
          onRefToggle={toggleRef}
          refDisabled={disabled}
          onOpenPromptLab={onOpenPromptLab ? openLab : undefined}
          active={pickerOpen || Boolean(promptLabOpen)}
        />
        <div className="flex min-w-0 items-center gap-1 sm:gap-1.5">
          {/* Asistan seçimi mikrofonun solunda, çerçevesiz (ChatGPT'nin model seçicisi gibi). */}
          <AgentSelect value={agent} onChange={onAgentChange} />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={handleMicClick}
                disabled={disabled}
                aria-label={
                  !speech.isSupported
                    ? t("chat.mic.unsupported")
                    : speech.isListening
                      ? t("chat.mic.stop")
                      : t("chat.mic.start")
                }
                aria-pressed={speech.isListening}
                data-mic-state={
                  !speech.isSupported
                    ? "unsupported"
                    : speech.isListening
                      ? "listening"
                      : "idle"
                }
                className={cn(
                  "relative size-9 rounded-full text-muted-foreground transition-colors hover:text-foreground @max-3xl/chat:size-8",
                  speech.isListening && "bg-brand-via/15 text-brand-deep hover:text-brand-deep",
                  !speech.isSupported &&
                    "opacity-50 cursor-not-allowed hover:text-muted-foreground",
                )}
              >
                {speech.isListening ? (
                  <span aria-hidden="true" className="mic-bars relative z-[1]">
                    <span />
                    <span />
                    <span />
                    <span />
                  </span>
                ) : (
                  <HugeiconsIcon
                    icon={speech.isSupported ? Mic01Icon : MicOff01Icon}
                    className="relative z-[1] size-[1.125rem]"
                  />
                )}
                {speech.isListening && (
                  <span aria-hidden="true" className="mic-listening-pulse" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={6}>
              {!speech.isSupported
                ? t("chat.mic.unsupported")
                : speech.isListening
                  ? t("chat.tooltip.micStop")
                  : t("chat.tooltip.mic")}
            </TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                onClick={handleSendClick}
                disabled={disabled || !hasContent}
                aria-label={t("chat.send")}
                className={cn(
                  "size-9 rounded-full bg-gradient-to-br from-brand-from via-brand-via to-brand-to p-0 text-white shadow-sm @max-3xl/chat:size-8",
                  "duration-200 ease-linear hover:brightness-110 hover:text-white",
                  "disabled:opacity-40 disabled:cursor-not-allowed",
                )}
              >
                <HugeiconsIcon icon={ArrowUp01Icon} className="size-5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={6}>
              {t("chat.send")}
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {/* Hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        className="hidden"
        onChange={handleFiles}
      />
      </div>
    </div>
  )
}
