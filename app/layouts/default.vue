<script setup lang="ts">
const route = useRoute();

function isActive(path: string) {
  return path === '/' ? route.path === '/' : route.path.startsWith(path);
}
</script>

<template>
  <div class="relative isolate w-full min-h-svh flex flex-col bg-(--page-bg) text-default">
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-inverted focus:shadow-md"
    >
      Skip to main content
    </a>

    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div class="page-backdrop absolute inset-0" />
    </div>

    <header class="sticky top-4 z-40 mt-4 px-4">
      <div class="glass mx-auto w-full max-w-7xl h-14 flex items-center gap-4 rounded-2xl border px-4">
        <NuxtLink
          to="/"
          class="flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <picture>
            <source
              type="image/webp"
              srcset="/_static/images/logo-32.webp 1x, /_static/images/logo-64.webp 2x"
            >
            <img
              src="/_static/images/logo.png"
              alt="Masyoudi Tools"
              width="224"
              height="173"
              decoding="async"
              class="w-8"
            >
          </picture>
        </NuxtLink>
        <nav
          aria-label="Primary"
          class="flex items-center gap-1 text-sm"
        >
          <UButton
            to="/"
            :variant="isActive('/') ? 'soft' : 'ghost'"
            color="neutral"
            size="sm"
            label="Home"
            class="min-h-10 px-3"
          />
          <UButton
            to="/tools"
            :variant="isActive('/tools') ? 'soft' : 'ghost'"
            color="neutral"
            size="sm"
            label="Tools"
            class="min-h-10 px-3"
          />
        </nav>
        <div class="ml-auto flex items-center gap-1 sm:gap-2">
          <SearchPalette />
          <AppTheme />
        </div>
      </div>
    </header>

    <main
      id="main-content"
      class="flex-1"
    >
      <div class="mx-auto w-full max-w-7xl px-4 py-8 sm:py-12">
        <slot />
      </div>
    </main>

    <footer class="mt-8 px-4 pb-6">
      <div class="glass-soft mx-auto flex w-full max-w-7xl flex-col gap-3 rounded-xl border px-5 py-4 text-sm text-toned sm:flex-row sm:items-center sm:justify-between">
        <p>Browser-only utilities. Nothing you paste or upload leaves this device.</p>
        <nav
          aria-label="Footer"
          class="flex items-center gap-4 text-sm"
        >
          <NuxtLink
            to="/"
            class="min-h-11 inline-flex items-center text-toned transition-colors hover:text-highlighted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Home
          </NuxtLink>
          <NuxtLink
            to="/tools"
            class="min-h-11 inline-flex items-center text-toned transition-colors hover:text-highlighted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Tool directory
          </NuxtLink>
        </nav>
      </div>
    </footer>
  </div>
</template>
