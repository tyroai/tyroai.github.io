import { toast } from "sonner"
import { FirstReplyToast } from "@/components/chat/FirstReplyToast"

/**
 * Sohbetin ilk mesajında bir kez çıkan bildirim.
 *
 * SAYFANIN ÜSTÜNDE, ortada. Veri yenileme bildirimi sağ altta kalıyor —
 * o ambiyans, bu ise kullanıcının BİR SANİYE ÖNCE yaptığı şeye verilen
 * cevap: "gönderdin, çalışıyor, beklemene gerek yok". Sağ altta kaçırılan
 * bir mesaj burada kaçırılmıyor. Sonner v2'de `position` toast BAŞINA
 * verilebiliyor, yani uygulamanın alt-orta yerleşimi değişmiyor.
 *
 * Süre metne göre: iki cümle okunacak, yenileme bildirimindeki gibi sonsuz
 * değil ama bir bakışlık da değil.
 */
export function showFirstReplyToast({ title, body, duration = 9000 }) {
  return toast.custom(() => <FirstReplyToast title={title} body={body} />, {
    position: "top-center",
    unstyled: true,
    duration,
    // Aynı sohbette ikinci kez çağrılırsa üst üste binmesin.
    id: "first-reply",
  })
}
