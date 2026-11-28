/**
 * Sesli notu sayfadan bağımsız açmak (Denetim Merkezi'nin kutucuğu): kutucuk paneli kapatır, pencere
 * header'daki `VoiceNoteHost`ta açılır (panel kapanınca kutucuk gider, pencere kalmalı).
 */
export const VOICE_EVENT = "tyro:voice-note"
export const requestVoiceNote = () => window.dispatchEvent(new Event(VOICE_EVENT))
