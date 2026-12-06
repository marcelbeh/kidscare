import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  // GitHub Pages serves this project below /kidscare/; local Vite stays at /.
  base: mode === "production" ? "/kidscare/" : "/",
  plugins: [react()],
  server: { host: "0.0.0.0" },
}));
