import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { visualizer } from "rollup-plugin-visualizer";
import { resolve } from "path";

const external = [
  /^react($|\/)/,
  /^react-dom($|\/)/,
  /^@ui-sdk\/core($|\/)/,
  /^class-variance-authority($|\/)/,
  /^clsx($|\/)/,
  /^tailwind-merge($|\/)/
];

const output = (format: "es" | "cjs") => ({
  format,
  preserveModules: true,
  preserveModulesRoot: resolve(__dirname, "src"),
  entryFileNames: `[name].${format === "es" ? "mjs" : "cjs"}`,
  chunkFileNames: `[name].${format === "es" ? "mjs" : "cjs"}`,
  globals: {
    react: "React",
    "react-dom": "ReactDOM",
    "react/jsx-runtime": "jsxRuntime",
    "react/jsx-dev-runtime": "jsxDevRuntime",
    "react-dom/client": "ReactDOM",
  },
});

const analyze = process.env.R95_VISUALIZE === "1";
const analyzeFile =
  process.env.R95_VISUALIZE_FILE ?? resolve(__dirname, "dist/stats.html");

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    ...(analyze
      ? [
          visualizer({
            filename: analyzeFile,
            gzipSize: true,
            template: "treemap",
          }),
        ]
      : []),
  ],
  build: {
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      name: "React95",
    },
    rolldownOptions: {
      external,
      output: [output("es"), output("cjs")],
    },
  },
});
