# masyoudi.github.io

## Features

- Nuxt application structure under `app/`.
- Nuxt UI components and centralized theme customization.
- Zod validation.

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
pnpm test
pnpm exec vue-tsc --noEmit --pretty false
```

## Project structure

```text
app/             Vue pages, layouts, components, composables, themes, and client utilities
shared/          Runtime-neutral types and utilities
config/          Environment example and theme generation configuration
```
