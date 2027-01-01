import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import { fileURLToPath } from "node:url"
import { SHARED } from "../../../demo/apps/viteApp.mjs"
export default defineConfig({ root: fileURLToPath(new URL(".", import.meta.url)), plugins: [react()], resolve: { alias: SHARED }, server: { port: 5300, strictPort: true } })
