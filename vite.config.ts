import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'
import { copyFileSync, mkdirSync, existsSync, cpSync } from 'fs'
import { build as viteBuild } from 'vite'

export default defineConfig({
  plugins: [
    vue(),
    {
      name: 'copy-manifest-and-icons',
      closeBundle() {
        const distDir = resolve(__dirname, 'dist')
        // Copy manifest.json
        copyFileSync(
          resolve(__dirname, 'public/manifest.json'),
          resolve(distDir, 'manifest.json')
        )
        // Copy icons
        const iconsSrc = resolve(__dirname, 'public/icons')
        const iconsDest = resolve(distDir, 'icons')
        if (existsSync(iconsSrc)) {
          mkdirSync(iconsDest, { recursive: true })
          cpSync(iconsSrc, iconsDest, { recursive: true })
        }
      }
    },
    {
      name: 'build-content-script',
      enforce: 'post',
      async closeBundle() {
        // Build the content script separately as IIFE so Chrome can load it
        await viteBuild({
          configFile: false,
          publicDir: false,
          build: {
            outDir: resolve(__dirname, 'dist/content'),
            emptyOutDir: true,
            lib: {
              entry: resolve(__dirname, 'src/content/tracker.ts'),
              formats: ['iife'],
              name: 'ChromeSupermanTracker',
              fileName: () => 'tracker.js'
            },
            rollupOptions: {
              output: {
                inlineDynamicImports: true
              }
            },
            minify: true
          }
        })
      }
    }
  ],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src')
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup: resolve(__dirname, 'src/popup/index.html'),
        analysis: resolve(__dirname, 'src/analysis/index.html'),
        'service-worker': resolve(__dirname, 'src/background/service-worker.ts')
      },
      output: {
        entryFileNames: (chunkInfo) => {
          if (chunkInfo.name === 'service-worker') {
            return 'service-worker.js'
          }
          return 'assets/[name]-[hash].js'
        },
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash].[ext]'
      }
    }
  }
})
