// ════════════════════════════════════════════════════════════════════════════
// useConfirm — onay penceresini tek state ile yönetir
// ────────────────────────────────────────────────────────────────────────────
// Bir sayfada birkaç farklı onay gerektiren eylem olunca (Ayarlar'da 5 tane)
// her biri için ayrı "açık mı" state'i tutmak hem gürültülü hem hataya açık.
// Burada tek bir bekleyen istek tutuluyor; eylemin kendisi isteğin içinde
// taşınıyor, böylece çağrı yeri tek satır kalıyor:
//
//   ask({ title: '…', message: '…', onConfirm: () => doIt() })
//   <ConfirmDialog {...confirmProps} />
//
// Kapanışta istek HEMEN silinmiyor: AnimatePresence çıkış animasyonu sürerken
// başlık/metin boşalıp pencere bir an boş görünürdü.
//
// Bileşen dosyasından ayrı: aynı dosyada hem bileşen hem hook dışa aktarmak
// Fast Refresh'i bozuyor (react-refresh/only-export-components).
// ════════════════════════════════════════════════════════════════════════════

import { useCallback, useState } from 'react'
import type { ConfirmTone } from '../components/ConfirmDialog'

export type ConfirmRequest = {
  title: string
  message: string
  rows?: Array<[string, string]>
  confirmLabel?: string
  cancelLabel?: string
  tone?: ConfirmTone
  /** Onaylanırsa çalışır. Promise dönerse pencere bitene kadar meşgul kalır. */
  onConfirm: () => void | Promise<void>
}

export function useConfirm() {
  const [req, setReq] = useState<ConfirmRequest | null>(null)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const ask = useCallback((r: ConfirmRequest) => {
    setReq(r)
    setOpen(true)
  }, [])

  const cancel = useCallback(() => setOpen(false), [])

  const confirm = useCallback(async () => {
    if (!req) return
    setBusy(true)
    try {
      await req.onConfirm()
    } finally {
      // Eylem patlasa bile pencere kapanır ve kilit açılır — aksi halde
      // kullanıcı kapatamadığı bir pencerede kalırdı. Hata mesajını eylemin
      // kendisi gösteriyor (toast/bant).
      setBusy(false)
      setOpen(false)
    }
  }, [req])

  return {
    ask,
    confirmProps: {
      open,
      busy,
      tone: req?.tone,
      title: req?.title ?? '',
      message: req?.message ?? '',
      rows: req?.rows,
      confirmLabel: req?.confirmLabel,
      cancelLabel: req?.cancelLabel,
      onConfirm: confirm,
      onCancel: cancel,
    },
  }
}
