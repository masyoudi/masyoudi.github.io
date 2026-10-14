<script setup lang="ts">
import { toolGroups } from '~/utils/tools/tools';

useSeoMeta({
  title: 'Tools',
  description: 'One tool per page, no accounts, no uploads. Each tool reads your input locally and forgets it when you leave.'
});
</script>

<template>
  <div class="max-w-3xl">
    <h1 class="text-balance text-3xl font-semibold tracking-tight text-highlighted">
      Tools
    </h1>
    <p class="mt-4 text-base leading-relaxed text-pretty text-toned">
      One tool per page, no accounts, no uploads. Each tool reads your input
      locally and forgets it when you leave.
    </p>

    <nav
      aria-label="Tool groups"
      class="mt-6 flex flex-wrap gap-2"
    >
      <UButton
        v-for="group in toolGroups"
        :key="group.id"
        :to="`#${group.id}`"
        variant="outline"
        color="secondary"
        size="sm"
        :label="group.name"
        class="dark:text-secondary-300"
      />
    </nav>

    <USeparator class="my-10" />

    <ToolsByGroup :detailed="true" />
  </div>
</template>
