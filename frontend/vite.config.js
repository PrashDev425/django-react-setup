import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";

export default defineConfig(({ mode }) => {
  const isDev = mode === "development";
  const DEV_BACKEND = "http://127.0.0.1:8000";

  return {
    plugins: [react()],

    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },

    server: isDev
      ? {
          port: 3000,
          proxy: {
            // Proxy API requests to Django
            "^/api/": {
              target: DEV_BACKEND,
              changeOrigin: true,
              secure: false,
            }
          },
        }
      : undefined,

    // Production build
    base: isDev ? "/" : "/static/",      // Django serves all static files under /static/
    publicDir: "public",    // keep default public folder handling

    build: {
      outDir: "../backend/app/frontend/build", // Django static folder
      assetsDir: "assets",                     // JS/CSS/images go under assets/
      emptyOutDir: true,
      rollupOptions: {
        output: {
          entryFileNames: `assets/[name].js`,
          chunkFileNames: `assets/[name].js`,
          assetFileNames: `assets/[name].[ext]`,
        },
      },
    },
  };
});
