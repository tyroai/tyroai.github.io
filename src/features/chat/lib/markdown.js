function stripCitations(chunk) {
  return chunk
    .replace(/^\s*\[\d{1,3}\]:\s*(?!https?:)\S+.*$/gim, "")
    .replace(/\[(\d{1,3})\]\((?!https?:)[^)]*\)/g, "")
    .replace(/(?<=\S)[ \t]?\[\d{1,3}\](?=[\s.,;:!?)\]]|$)/gm, "")
}

function outsideCode(text, fn) {
  return text
    .split(/(```[\s\S]*?```|`[^`\n]*`)/g)
    .map((part, i) => (i % 2 === 1 ? part : fn(part)))
    .join("")
}

export function normalizeBotMarkdown(text) {
  if (typeof text !== "string") return text ?? ""
  return (
    outsideCode(text, stripCitations)
      .replace(/<br\s*\/?>/gi, "  \n")
      .replace(/<hr\s*\/?>/gi, "\n\n---\n\n")
      .replace(/<\/?p\s*\/?>/gi, "\n\n")
      .replace(/<\/?(?:b|strong)\s*>/gi, "**")
      .replace(/<\/?(?:i|em)\s*>/gi, "*")
      .replace(/<\/?u\s*>/gi, "")
      .replace(/!\[([^\]]*)\]\((?!https?:|data:)[^)]*\)/gi, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  )
}
