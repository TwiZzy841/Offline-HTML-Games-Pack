import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) => ({
  base: './',
  assetsInclude: ['**/*.glb'],
  plugins: [react(), ...(mode === 'portable' ? [viteSingleFile()] : [])],
  build: {
    outDir: mode === 'portable' ? 'dist/portable' : 'dist/app',
    chunkSizeWarningLimit: 1600,
  },
}))
