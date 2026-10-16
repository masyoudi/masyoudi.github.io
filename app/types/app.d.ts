import type { vHtmlSafe } from '~/directives/html-safe';

declare module 'vue' {
  interface GlobalDirectives {
    vHtmlSafe: typeof vHtmlSafe;
  }
}

export {};
