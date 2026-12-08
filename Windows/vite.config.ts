import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const proxyConfig = {
  "/__kmr_official": {
    target: "https://keymouserank.objwep.chatgpt.site",
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/^\/__kmr_official/, ""),
  },
};

export default defineConfig({
  plugins: [react()],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    proxy: proxyConfig,
  },
  preview: {
    proxy: proxyConfig,
  },
  build: {
    target: ["es2021", "chrome105", "safari13"],
    outDir: "dist",
  },
});
