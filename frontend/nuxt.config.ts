// @ts-ignore
import tailwindcss from "@tailwindcss/vite";
import { defineNuxtConfig } from 'nuxt/config'

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-04-03',
  future: {
    compatibilityVersion: 4,
  },
  srcDir: 'app',
  ssr: false, // SPA mode — backend serves static files
  devtools: { enabled: true },
  app: {
    head: {
      title: 'IWMS - Integrated Warehouse Management System',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      ],
      link: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Noto+Sans+Lao:wght@100..900&family=Phetsarath&display=swap' }
      ]
    }
  },
  modules: ['@pinia/nuxt'],
  typescript: {
    tsConfig: {
      compilerOptions: {
        module: 'ESNext',
        moduleResolution: 'Node'
      }
    }
  },

  // @ts-ignore
  nitro: {
    devProxy: {
      '/api': {
        target: 'http://localhost:4000/api',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:4000/uploads',
        changeOrigin: true,
      }
    },
    output: {
      publicDir: '../../backend/public', // Build output goes to backend/public
    },
  },

  vite: {
    plugins: [
      tailwindcss(),
    ],
    optimizeDeps: {
      include: [
        '@vue/devtools-core',
        '@vue/devtools-kit',
        'pinia',
        'lucide-vue-next',
      ]
    }
  },
  css: [
    '~/assets/css/main.css',
    'material-icons/iconfont/material-icons.css'
  ],
})
