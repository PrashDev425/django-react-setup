import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { viteStaticCopy } from "vite-plugin-static-copy";

export default defineConfig(({ mode }) => {
  const isDev = mode === "development";
  const DEV_BACKEND = "http://127.0.0.1:8000";

  return {
    plugins: [
      react(),

      // Copy everything from public/ → dist/assets/
      viteStaticCopy({
        targets: [
          {
            src: "public/*",
            dest: "assets", // put in build/assets/
          },
        ],
      }),

      // Rewrite index.html asset references to /static/assets/
      {
        name: "rewrite-paths",
        transformIndexHtml(html) {
          return html.replace(/(["'(])\/(.*?)\.(svg|png|jpg|jpeg|gif|ico)/g, `$1/static/assets/$2.$3`);
        },
      },
    ],

    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },

    server: isDev
      ? {
          port: 3000,
          proxy: {
            "^/api/": {
              target: DEV_BACKEND,
              changeOrigin: true,
              secure: false,
            },
            "^/static/": {
              target: DEV_BACKEND,
              changeOrigin: true,
              secure: false,
            },
          },
        }
      : undefined,

    base: "/static/", // all assets are served under /static/
    publicDir: false, // disable default handling of public/

    build: {
      outDir: "../backend/app/frontend/build", // Django static folder
      assetsDir: "assets", // everything in build/assets/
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
