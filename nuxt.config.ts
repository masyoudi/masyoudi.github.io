import { colors, createAssetColors } from './config/colors';

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/ui', '@nuxt/eslint'],

  // Prerendered HTML per route: crawlers and link previews see real content, and the first
  // paint no longer waits for the client bundle. `nuxt generate` writes the static output.
  ssr: true,
  pages: {
    pattern: ['**/*.vue', '!**/_components/**', '!**/*/_utils/**']
  },

  devtools: {
    enabled: true
  },

  app: {
    buildAssetsDir: '/_assets/',
    head: {
      // The interface is written in English, so the document language says so.
      htmlAttrs: { lang: 'en' }
    }
  },

  css: ['~/assets/css/main.css'],

  ui: {
    colorMode: true,
    theme: {
      colors: [...Object.keys(colors), 'error']
    },
    experimental: {
      // Only generate CSS for the components actually used in app/, which trims the
      // render-blocking stylesheet. Safe here: no dynamic <component :is> usage.
      componentDetection: true
    }
  },

  srcDir: 'app/',

  future: {
    compatibilityVersion: 4
  },

  experimental: {
    payloadExtraction: false,
    renderJsonPayloads: true,
    viteEnvironmentApi: true
  },
  compatibilityDate: '2024-11-01',

  vite: {
    server: {
      open: true
    },
    optimizeDeps: {
      include: [
        '@vueuse/core',
        '@vueuse/components',
        'chroma-js',
        'tailwind-variants',
        'theme-colors',
        'xss',
        'zod'
      ]
    }
  },

  typescript: {
    strict: true,
    tsConfig: {
      compilerOptions: {
        allowArbitraryExtensions: true,
        types: ['./app/types/app.d.ts']
      }
    }
  },

  telemetry: false,

  hooks: {
    'build:before': () => createAssetColors()
  },

  eslint: {
    config: {
      formatters: true,
      stylistic: {
        semi: true,
        quotes: 'single',
        commaDangle: 'never',
        arrowParens: true
      }
    }
  },

  fonts: {
    families: [
      { name: 'IBM Plex Sans', provider: 'google', weights: [400, 500, 600, 700], styles: ['normal'] },
      { name: 'IBM Plex Mono', provider: 'google', weights: [400, 500], styles: ['normal'] }
    ]
  },

  icon: {
    provider: 'none',
    serverBundle: false,
    clientBundle: {
      // The default scan glob omits .ts files, which is where app.config.ts keeps the
      // icon map, so TypeScript is added to the scan patterns.
      scan: { globInclude: ['**/*.{vue,ts,js,jsx,tsx,md,mdc,mdx,yml,yaml}'] },
      sizeLimitKb: 512
    }
  }
});
