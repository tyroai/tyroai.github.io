import { SpeakingCore } from "./SpeakingCore"

/**
 * SES · AÇIK (`speakinglight`) — kabuğu TEMADAN, rengi iki noktadan alan kart
 * (2026-09-11, iki turda istendi: önce *"bu voice kartın bir tane light
 * temalı kartını yapacaz… orb light temada nasıl görünür bakmak lazım"*,
 * sonra *"sadece orbun arkası ve buton renk paletinin rengi olsun; açık
 * temada beyaz olsun arka plan, koyu tema seçildiğinde dark theme'e uygun
 * olsun"*).
 *
 * ⚠️ **DEĞİŞEN TEK EKSEN RENK.** Kompozisyon, ölçüler, akış ve küre
 * geometrisi Ses kartının aynısı (`SpeakingCore`); ayrışan her şey
 * `SpeakingVariants.css`teki token bloğunda ve gerekçeleri orada yazılı.
 *
 * ⚠️ **AİLENİN TEMAYI İZLEYEN TEK ÜYESİ.** Ses ve Ses · Çekim iki temada da
 * koyu; bu kart uygulamanın `--card`/`--foreground` tokenlarını kullanıyor,
 * yani açık temada beyaz, koyu temada koyu.
 *
 * ⚠️ **PALET DÖRT YERDE**: kürenin noktaları · kürenin arkasındaki havuz ·
 * düğme · kaşın yanındaki nokta. Üçü temaya göre döner (açık temada paletin
 * koyu tonu, koyu temada açık tonu); ayrıntı `SpeakingVariants.css`te.
 * `mix: 0` — karışım JS'te YAPILMIYOR, renk kararının tamamı CSS'te.
 *
 * ⚠️ **ÇEKİM KUYUSU BU KARTTA DA AÇIK** (2026-09-11, istek: *"voice light'a
 * orbun üstüne gelince çıkan animasyon efektini koyabilir miyiz, voice
 * gravity'deki"*). `orbMode="well"` — iki kart artık aynı jesti konuşuyor ve
 * ayrımları yalnız RENK: bu kart temayı izleyip paleti dört noktada
 * kullanıyor, Ses · Çekim kabuğunu tümüyle paletten kuruyor.
 *
 * ⚠️ Renk TUVALİN `color`undan okunur, `--sp-orb` değişkeninden değil:
 * içinde `var()` taşıyan bir özel değişken çözülmemiş döner ve nokta siyah
 * çizilir (ölçüldü, bkz. `drawSpeaking.js`).
 */
const LIGHT_DOT = { prop: "color", mix: 0, target: [0, 0, 0] }

export function SpeakingLightCard(props) {
  return <SpeakingCore {...props} variant="light" orbMode="well" dot={LIGHT_DOT} />
}
