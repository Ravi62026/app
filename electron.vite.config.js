import { defineConfig } from 'vite'

export default defineConfig({
  build: {
    // Remove lib mode - use standard rollup bundling
    rollupOptions: {
      input: {
        index: 'src/main/index.js',
        preload: 'src/main/preload.js'
      },
      output: {
        dir: 'dist/main',
        format: 'es',
        entryFileNames: '[name].mjs',
      },
      external: [
        'electron',
        'path',
        'url',
        'child_process',
        'electron-store',
        'conf',
        'atomically',
        'stubborn-fs',
        'env-paths',
        'node:fs',
        'node:fs/promises',
        'node:path',
        'node:util',
        'node:process',
        'node:crypto',
        'node:assert',
        'node:events',
        'node:stream',
        'node:os',
        'node:url'
      ]
    },
    outDir: 'dist/main',
    emptyOutDir: true,
  },
})
