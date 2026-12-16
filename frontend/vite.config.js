import { defineConfig } from 'vite'

export default defineConfig({
  oxc: { jsx: { runtime: 'automatic' } },
  server: {
    proxy: {
      '/api': process.env.KOMOREBI_API_PROXY_TARGET || 'http://127.0.0.1:5182',
      '/avatars': process.env.KOMOREBI_API_PROXY_TARGET || 'http://127.0.0.1:5182',
    },
  },
})
