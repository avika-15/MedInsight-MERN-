import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // In development, proxy /api/* to the Express server
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    rollupOptions: {
      output: {
        // Chunk splitting for smaller bundles
        manualChunks: {
          vendor:   ['react', 'react-dom'],
          charts:   ['recharts'],
          router:   ['react-router-dom'],
        },
      },
    },
  },
})
