import { defineConfig } from 'vite';

// GitHub Pages project sites live at https://<user>.github.io/<repo>/ so base must be '/<repo>/'.
// The deploy workflow sets BASE_PATH automatically from the repo name.
// Capacitor (iOS) loads from a local bundle, so build it with BASE_PATH=/ :  BASE_PATH=/ npm run build
export default defineConfig({
  base: process.env.BASE_PATH || './', // './' works for both Pages subpaths and Capacitor
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 900, // three.js is big; that's expected
    rollupOptions: { output: { manualChunks: (id) => (id.includes('node_modules/three') ? 'three' : undefined) } },
  },
});
