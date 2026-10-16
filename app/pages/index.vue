<script setup lang="ts">
useSeoMeta({
  title: 'Small browser tools for everyday data chores',
  description: 'Small tools for everyday data chores. Paste data, get an answer, and nothing you paste leaves your browser.'
});
</script>

<template>
  <div>
    <section
      aria-label="Introduction"
      class="max-w-3xl"
    >
      <h1 class="text-balance text-3xl font-semibold tracking-tight text-highlighted sm:text-4xl">
        Small tools for everyday data chores.
      </h1>
      <p class="mt-4 text-base leading-relaxed text-pretty text-toned">
        Paste data, get an answer. Every tool on this site runs entirely in your
        browser, so nothing you paste or drop is uploaded anywhere.
      </p>
      <div class="mt-6">
        <UButton
          to="/tools"
          color="primary"
          size="lg"
          label="Open tool directory"
          class="min-h-8.5 px-4"
        />
      </div>
    </section>

    <USeparator class="my-10 sm:my-12" />

    <ToolsByGroup :detailed="false" />
  </div>
</template>
