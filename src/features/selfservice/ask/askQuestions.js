export const ASK_QUESTIONS = {
  team: ["approve", "overlap", "delegate"],
  teammates: ["overlap", "approver", "handover"],
  mixed: ["approve", "overlap", "delegate"],
}

export function askQuestions(tab, t) {
  const ids = ASK_QUESTIONS[tab]
  if (!ids) return []
  return ids.map((id) => ({ id, text: t(`selfService.askBox.q.${id}`) }))
}
