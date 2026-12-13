import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { config } from './src/config.ts'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'site-meta',
      transformIndexHtml: (html) => html.replace(/%(\w+)%/g, (_, key: keyof typeof config.site) => config.site[key]),
    },
  ],
})
