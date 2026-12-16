import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

// The lab reads the engine's source directly so edits show up without a build.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      graditar: fileURLToPath(new URL("../../packages/graditar/src/index.ts", import.meta.url)),
    },
  },
});
