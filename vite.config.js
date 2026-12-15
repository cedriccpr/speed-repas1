import { resolve } from "node:path";
import { defineConfig } from "vite";

// base "./" : le site fonctionne aussi bien à la racine d'un domaine
// que dans un sous-dossier (GitHub Pages, par exemple).
export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        admin: resolve(import.meta.dirname, "admin.html"),
      },
    },
  },
});
