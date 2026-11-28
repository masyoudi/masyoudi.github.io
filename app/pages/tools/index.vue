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

const matchingCount = computed(() => {
  const normalized = query.value.trim().toLowerCase();
  return tools.filter((tool) => {
    if (selectedGroup.value !== 'all' && tool.group !== selectedGroup.value) {
      return false;
    }
    if (!normalized) {
      return true;
    }
    return (
      tool.name.toLowerCase().includes(normalized)
      || tool.tagline.toLowerCase().includes(normalized)
      || tool.description.toLowerCase().includes(normalized)
      || tool.slug.toLowerCase().includes(normalized)
    );
  }).length;
});

function resetFilter() {
  query.value = '';
  selectedGroup.value = 'all';
}
</script>

<template>
  <div class="space-y-8 sm:space-y-10">
    <section
      aria-label="Directory controls"
      class="glass-panel glass-enter rounded-xl border p-5 sm:p-7"
    >
      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end">
        <div class="lg:col-span-7">
          <h1 class="text-balance text-3xl font-semibold tracking-tight text-highlighted sm:text-4xl">
            Tool Directory
          </h1>
          <p class="mt-3 max-w-2xl text-base leading-relaxed text-pretty text-toned">
            One tool per page, no accounts, no uploads. Each tool reads your input locally,
            states its limits up front, and forgets your data when you leave.
          </p>
        </div>

        <div class="lg:col-span-5">
          <UFormField label="Filter tools by name or task">
            <UInput
              v-model="query"
              icon="ph:magnifying-glass-bold"
              size="lg"
              placeholder="Try JSON, Base64, regex, SVG..."
              class="w-full"
            />
          </UFormField>
        </div>
      </div>

      <div
        role="region"
        aria-label="Category filter"
        class="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-default pt-5"
      >
        <div class="flex flex-wrap items-center gap-2">
          <UButton
            :variant="selectedGroup === 'all' ? 'solid' : 'outline'"
            :color="selectedGroup === 'all' ? 'primary' : 'neutral'"
            size="md"
            :label="`All (${tools.length})`"
            class="min-h-11 px-4"
            @click="selectedGroup = 'all'"
          />
          <UButton
            v-for="group in toolGroups"
            :key="group.id"
            :variant="selectedGroup === group.id ? 'solid' : 'outline'"
            :color="selectedGroup === group.id ? 'primary' : 'neutral'"
            :icon="group.icon"
            size="md"
            :label="`${group.name} (${toolsInGroup(group.id).length})`"
            class="min-h-11 px-4"
            @click="selectedGroup = group.id"
          />
        </div>

        <div class="flex items-center gap-3">
          <span class="font-mono text-xs text-muted">
            Showing {{ matchingCount }} of {{ tools.length }}
          </span>
          <UButton
            v-if="hasActiveFilter"
            variant="ghost"
            color="neutral"
            icon="ph:x-bold"
            size="md"
            label="Reset filter"
            class="min-h-11 px-3.5"
            @click="resetFilter"
          />
        </div>
      </div>
    </section>

    <ToolsByGroup
      :detailed="true"
      :query="query"
      :active-group="selectedGroup"
      @reset="resetFilter"
    />
  </div>
</template>
