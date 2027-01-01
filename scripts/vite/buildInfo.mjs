import { execFileSync } from "node:child_process"

const NOTES = 12

function buildSha() {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim()
  } catch {
    return "dev"
  }
}

async function releaseNotes() {
  const { CHANGELOG } = await import(new URL("../../src/data/changelog.js", import.meta.url))
  return CHANGELOG.filter((e) => e.audience !== "admins" && e.kind !== "fix")
    .slice(0, NOTES)
    .map(({ id, kind, title, to, route }) => ({ id, kind, title, to, route }))
}

export function buildInfo() {
  const sha = buildSha()
  const builtAt = new Date().toISOString()
  let notes = []
  return {
    name: "tyro-build-info",
    async config() {
      notes = await releaseNotes()
      const info = { sha: sha.slice(0, 12), builtAt, seen: notes.map((n) => n.id) }
      return { define: { "import.meta.env.TYRO_BUILD": JSON.stringify(info) } }
    },
    transformIndexHtml() {
      return [
        {
          tag: "meta",
          attrs: { name: "tyro-build", content: sha.slice(0, 12) },
          injectTo: "head",
        },
      ]
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "version.json",
        source: JSON.stringify({ sha, builtAt, notes }),
      })
    },
  }
}
