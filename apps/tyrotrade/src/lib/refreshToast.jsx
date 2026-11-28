import { toast } from "sonner"
import { DataRefreshToast } from "@/components/common/DataRefreshToast"

/**
 * The one way to surface a data refresh.
 *
 * Every refresh in the app goes through here so they can't drift apart in
 * wording, placement or behaviour — the auto-refresh after sign-in and Data
 * Management's own button are the same event to a user, and looked like two
 * different features when each rendered its own toast.
 *
 * Bottom-right, unlike the app's other toasts: a refresh is ambient progress,
 * not a reply to something you just did, so it belongs out of the way rather
 * than under the cursor. `position` is per-toast in sonner v2, so this doesn't
 * move anything else.
 *
 * Usage:
 *   const t = startRefreshToast({ title })
 *   t.progress({ label, step, totalSteps, fraction })
 *   t.success({ title, detail })   // or t.error({ title, detail })
 */
const OPTS = { position: "bottom-right", unstyled: true, duration: Infinity }

export function startRefreshToast({ title }) {
  const id = toast.custom(() => <DataRefreshToast state="loading" title={title} />, OPTS)

  return {
    id,
    /** `fraction` (0–1) çubuğun gerçek dolgusu; verilmezse adım/toplam. Adım yazısı ("3/4" = üçüncü adım
     *  sürüyor) ile dolgu ayrı tutulur: yoksa son adım BAŞLARKEN çubuk %100 oluyordu.
     * @param {{ label: string, step: number, totalSteps: number, fraction?: number }} p */
    progress({ label, step, totalSteps, fraction }) {
      toast.custom(
        () => (
          <DataRefreshToast
            state="loading"
            title={title}
            detail={label}
            current={step}
            total={totalSteps}
            fraction={fraction}
          />
        ),
        { ...OPTS, id },
      )
    },
    success({ title: t, detail }) {
      toast.custom(() => <DataRefreshToast state="success" title={t} detail={detail} />, {
        ...OPTS,
        id,
        duration: 4500,
      })
    },
    /**
     * @param {{
     *   title: string,
     *   detail?: string,
     *   action?: { label: string, onClick: () => void },
     *   explain?: { headline: string | null, action: string | null, detailsLabel: string },
     *   copy?: { text: string, label: string, copiedLabel: string },
     * }} opts
     */
    error({ title: t, detail, action, explain, copy }) {
      // Eylemli hata daha uzun yaşar: kullanıcı okuyup düğmeye basacak.
      // Açıklamalı/kopyalanabilir hata EN uzun: iki cümle okunacak ve rapor
      // bir yere yapıştırılacak (sonner üstüne gelindiğinde zaten durur).
      const duration = explain?.headline || copy ? 30000 : action ? 15000 : 8000
      toast.custom(
        () => (
          <DataRefreshToast
            state="error"
            title={t}
            detail={detail}
            action={action}
            explain={explain}
            copy={copy}
          />
        ),
        { ...OPTS, id, duration },
      )
    },
  }
}

/**
 * Tek atımlık sonuç bildirimi — yükleme aşaması olmayan işler için.
 *
 * Aynı koyu yüzeyi kullanır. Sebebi tutarlılık: kullanıcı için "veri
 * güncellendi" ile "kayıt güncellendi" aynı türden olay ve iki ayrı görsel
 * dilde konuşmaları, ikisini de yeniden öğrenmek demekti. Sonner'ın kendi
 * stilli toast'ı bu uygulamada açık bir kart ve sayfanın içinde kayboluyor;
 * bu slab bir bakışta görünüyor.
 */
export function showResultToast({ state = "success", title, detail }) {
  return toast.custom(
    () => <DataRefreshToast state={state} title={title} detail={detail} />,
    { ...OPTS, duration: state === "error" ? 9000 : 5000 },
  )
}
