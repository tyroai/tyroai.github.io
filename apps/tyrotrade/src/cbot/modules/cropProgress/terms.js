/** Aşama adından terim kimliği: "settingPods" → "cropStageSettingPods" (açıklama `cbot.term.<kimlik>`). */
export const stageTermId = (stage) => `cropStage${stage.charAt(0).toUpperCase()}${stage.slice(1)}`
