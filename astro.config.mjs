import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
  site: 'https://rakledsolutions.com',
  trailingSlash: 'always',
  // Keep spaces between inline elements. Astro 7 drops them by default.
  compressHTML: true,
  build: { format: 'directory', inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
    // Keep vendor prefixes for the browsers visitors really use.
    build: { cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'] },
  },
});
