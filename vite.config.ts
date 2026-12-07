import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // @/components/Header  →  <root>/components/Header
      { find: /^@\//, replacement: root },
      // أي import من "next-intl" يذهب إلى طبقة الترجمة المحلية
      { find: /^next-intl$/, replacement: `${root}i18n/next-intl.tsx` },
    ],
  },
});