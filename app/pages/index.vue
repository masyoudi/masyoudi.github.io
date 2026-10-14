<script setup lang="ts">
useSeoMeta({
  title: 'Small browser tools for everyday data chores',
  description: 'Small tools for everyday data chores. Paste data, get an answer, and nothing you paste leaves your browser.'
});
</script>

<template>
  <div class="max-w-3xl">
    <h1 class="text-balance text-3xl font-semibold tracking-tight text-highlighted sm:text-4xl">
      Small tools for everyday data chores.
    </h1>
    <p class="mt-4 text-base leading-relaxed text-pretty text-toned">
      Paste data, get an answer. Every tool on this page runs entirely in your
      browser, so nothing you paste is uploaded anywhere.
    </p>
    <div class="mt-6">
      <UButton
        to="/tools"
        color="primary"
        size="lg"
        label="Browse all tools"
      />
    </div>

    <USeparator class="my-10" />

    <ToolsByGroup :detailed="false" />
  </div>
</template>
