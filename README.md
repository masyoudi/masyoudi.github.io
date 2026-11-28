# masyoudi.github.io

Small browser tools for everyday data chores. Every tool runs entirely in the browser with no uploads or server-side processing.

## Tools

- **JSON**: JSON to TypeScript, JSON Formatter, Go Struct and JSON, Rust Serde Struct and JSON, JSON and YAML
- **Text Encoding**: Base64 Encode and Decode, URL Encode and Decode, UUID Generator and Inspector, Random Text and String Generator
- **Inspect & Test**: JWT Decoder, Regex Tester, Unix Timestamp & Date Inspector
- **Media**: Image Compression, Favicon Generator, Image to Base64, Color Palette Extractor, Image Resize

## Features

- Nuxt 4 application structure under `app/` with static prerendering (`nuxt generate`).
- Nuxt UI v4 components, Tailwind CSS v4, and dynamic `oklch` theme colors.
- Client-side syntax highlighting powered by Shiki.
- Sanitized HTML rendering via custom `v-html-safe` directive (`xss`).

## Requirements

- Node.js supported by the Nuxt version declared in `package.json`.
- pnpm using the version declared in the `packageManager` field.

## Setup

Install dependencies:

```bash
pnpm install
```

Create the local environment file:

```bash
cp config/example.env config/.env
```

Start the development server:

```bash
pnpm dev
```

The host and port are read from `config/.env`.

## Commands

```bash
pnpm dev
pnpm build
pnpm preview
pnpm generate
pnpm lint
pnpm lint:fix
pnpm exec vue-tsc --noEmit --pretty false
```

## Project structure

```text
app/
  assets/        Tailwind CSS v4 and generated theme color variables
  components/    Shared tool shell, code block, date picker, upload, theme switcher, and command palette
  directives/    Custom Vue directives (v-html-safe)
  layouts/       Application layout
  pages/         Landing page and individual tool pages under /tools/*
  plugins/       Nuxt plugins for global directive registration
  theme/         Component variant themes (tailwind-variants)
  types/         Global and component TypeScript declarations
  utils/         General browser utilities (clipboard) and tool-specific logic under utils/tools/
shared/          Shared color palette definitions
config/          Environment example and build-time color variable generator
```
