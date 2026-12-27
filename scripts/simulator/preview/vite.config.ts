// npx vite build -c scripts/simulator/preview/vite.config.ts  →  dist-preview/ (static files, opens from any folder)
import path from "node:path"; import { fileURLToPath } from "node:url";
import { defineConfig } from "vite"; import react from "@vitejs/plugin-react"; import tailwind from "@tailwindcss/vite";
const here = path.dirname(fileURLToPath(import.meta.url)), site = path.resolve(here, "../../..");
export default defineConfig({ root: here, base: "./", mode: "preview", publicDir: path.join(site, "public"), plugins: [react(), tailwind()], resolve: { alias: { "@": path.join(site, "src") } }, server: { port: 5199, fs: { allow: [site] } }, build: { outDir: path.join(site, "dist-preview"), emptyOutDir: true, copyPublicDir: false } });
