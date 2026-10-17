<script setup lang="ts">
import { toolGroups, tools, toolsInGroup } from '~/utils/tools/tools';
import type { ToolGroup } from '~/utils/tools/tools';

useSeoMeta({
  title: 'Tools',
  description: 'One tool per page, no accounts, no uploads. Each tool reads your input locally and forgets it when you leave.'
});

const query = ref('');
const selectedGroup = ref<ToolGroup | 'all'>('all');

const hasActiveFilter = computed(() => query.value.trim() !== '' || selectedGroup.value !== 'all');

function resetFilter() {
  query.value = '';
  selectedGroup.value = 'all';
}
</script>

<template>
  <div>
    <section
      aria-label="Directory controls"
      class="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end"
    >
      <div class="lg:col-span-7">
        <h1 class="text-balance text-3xl font-semibold tracking-tight text-highlighted sm:text-4xl">
          Tool Directory
        </h1>
        <p class="mt-4 max-w-2xl text-base leading-relaxed text-pretty text-toned">
          One tool per page, no accounts, no uploads. Each tool reads your input
          locally, states its limits up front, and forgets your data when you leave.
        </p>
      </div>

      <div class="lg:col-span-5">
        <UFormField label="Filter tools by name or task">
          <UInput
            v-model="query"
            icon="ph:magnifying-glass-bold"
            size="lg"
            placeholder="Try JSON, Base64, regex, favicon..."
            class="w-full"
          />
        </UFormField>
      </div>
    </section>

    <div
      role="region"
      aria-label="Category filter"
      class="mt-6 flex flex-wrap items-center justify-between gap-3"
    >
      <div class="flex flex-wrap gap-2">
        <UButton
          :variant="selectedGroup === 'all' ? 'solid' : 'outline'"
          :color="selectedGroup === 'all' ? 'primary' : 'neutral'"
          size="md"
          :label="`All (${tools.length})`"
          class="min-h-8.5 px-3.5"
          @click="selectedGroup = 'all'"
        />
        <UButton
          v-for="group in toolGroups"
          :key="group.id"
          :variant="selectedGroup === group.id ? 'solid' : 'outline'"
          :color="selectedGroup === group.id ? 'primary' : 'neutral'"
          size="md"
          :label="`${group.name} (${toolsInGroup(group.id).length})`"
          class="min-h-8.5 px-3.5"
          @click="selectedGroup = group.id"
        />
      </div>

      <UButton
        v-if="hasActiveFilter"
        variant="ghost"
        color="neutral"
        icon="ph:x-bold"
        size="md"
        label="Reset filter"
        class="min-h-8.5 px-3"
        @click="resetFilter"
      />
    </div>

    <USeparator class="my-10 sm:my-12" />

    <ToolsByGroup
      :detailed="true"
      :query="query"
      :active-group="selectedGroup"
      @reset="resetFilter"
    />
  </div>
</template>
