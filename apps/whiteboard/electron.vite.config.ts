import react from '@vitejs/plugin-react'
import { externalizeDepsPlugin } from 'electron-vite'
import { defineConfig } from '../../fork/brand/vite'

export default defineConfig({
  main: {
    plugins: [
      externalizeDepsPlugin({
        exclude: [
          '@genoffice/electron-utils',
          '@genoffice/ai-provider',
          '@genoffice/ai-search',
          '@genoffice/i18n',
          '@genoffice/ui',
          '@genoffice/vsdx-reader',
          'zod',
        ],
      }),
    ],
  },
  preload: {},
  renderer: { plugins: [react()] },
})
