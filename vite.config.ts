import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { config } from './src/config.ts'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    {
      name: 'site-meta',
      transformIndexHtml: (html) =>
        html
          .replace('<title>Portfolio</title>', `<title>${config.site.title}</title>`)
          .replace('<meta name="description" content="Portfolio" />', `<meta name="description" content="${config.site.description}" />`),
    },
  ],
})
