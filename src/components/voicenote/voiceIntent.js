export const VOICE_EVENT = "tyro:voice-note"
export const requestVoiceNote = () => window.dispatchEvent(new Event(VOICE_EVENT))
