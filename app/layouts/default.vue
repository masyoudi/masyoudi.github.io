<script setup lang="ts">
const route = useRoute();

function isActive(path: string) {
  return path === '/' ? route.path === '/' : route.path.startsWith(path);
}
</script>

<template>
  <div class="relative isolate w-full min-h-svh flex flex-col bg-default text-default">
    <div
      aria-hidden="true"
      class="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      <div class="page-backdrop absolute inset-0" />
      <div class="page-grid absolute inset-0" />
    </div>
    <header class="sticky top-4 z-40 mt-4 px-4">
      <div class="glass mx-auto w-full max-w-7xl h-14 flex items-center gap-4 rounded-xl border border-default dark:border-accented shadow-xs px-4">
        <NuxtLink
          to="/"
          class="flex items-center"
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
          />
          <UButton
            to="/tools"
            :variant="isActive('/tools') ? 'soft' : 'ghost'"
            color="neutral"
            size="sm"
            label="Tools"
          />
        </nav>
        <div class="ml-auto flex items-center gap-1 sm:gap-2">
          <SearchPalette />
          <AppTheme />
        </div>
      </div>
    </header>
    <main class="flex-1">
      <div class="mx-auto w-full max-w-7xl px-4 py-10 sm:py-12">
        <slot />
      </div>
    </main>
    <footer class="glass-soft border-t border-default">
      <div class="mx-auto w-full max-w-7xl px-4 h-14 flex items-center text-sm text-muted">
        <p>Small tools that run entirely in your browser.</p>
      </div>
    </footer>
  </div>
</template>
