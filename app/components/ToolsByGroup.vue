<script setup lang="ts">
import { toolGroups, toolsInGroup } from '~/utils/tools/tools';
import type { ToolEntry, ToolGroup, ToolGroupInfo } from '~/utils/tools/tools';

const props = withDefaults(defineProps<{
  detailed: boolean;
  query?: string;
  activeGroup?: ToolGroup | 'all';
}>(), {
  query: '',
  activeGroup: 'all'
});

const emit = defineEmits<{
  reset: [];
}>();

interface FilteredGroup {
  group: ToolGroupInfo;
  index: string;
  items: ToolEntry[];
}

const filteredGroups = computed<FilteredGroup[]>(() => {
  const normalizedQuery = props.query.trim().toLowerCase();

  return toolGroups
    .map((group, gi) => {
      if (props.activeGroup !== 'all' && group.id !== props.activeGroup) {
        return null;
      }

      const items = toolsInGroup(group.id).filter((tool) => {
        if (normalizedQuery === '') {
          return true;
        }
        return (
          tool.name.toLowerCase().includes(normalizedQuery)
          || tool.tagline.toLowerCase().includes(normalizedQuery)
          || tool.description.toLowerCase().includes(normalizedQuery)
          || tool.slug.toLowerCase().includes(normalizedQuery)
        );
      });

      if (items.length === 0) {
        return null;
      }

      return {
        group,
        index: String(gi + 1).padStart(2, '0'),
        items
      };
    })
    .filter((entry): entry is FilteredGroup => entry !== null);
});
</script>

<template>
  <div>
    <!-- Empty state when filter matches nothing (R-27) -->
    <div
      v-if="filteredGroups.length === 0"
      role="status"
      class="glass-panel rounded-xl border border-dashed p-8 text-center sm:p-10"
    >
      <p class="text-base font-semibold text-highlighted">
        No tools match "{{ props.query.trim() }}"
      </p>
      <p class="mt-1.5 text-sm text-toned">
        Try another keyword such as JSON, Base64, regex, timestamp, or SVG, or reset the filter to view all tools.
      </p>
      <div class="mt-5 flex justify-center">
        <UButton
          color="neutral"
          variant="outline"
          size="md"
          label="Reset filter"
          class="min-h-11 px-4"
          @click="emit('reset')"
        />
      </div>
    </div>

    <!-- Compact 2-column frosted workbench grid for the Home page -->
    <div
      v-else-if="!detailed"
      class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-7"
    >
      <section
        v-for="entry in filteredGroups"
        :id="entry.group.id"
        :key="entry.group.id"
        :aria-label="entry.group.name"
        class="glass-panel scroll-mt-24 flex flex-col rounded-xl border p-5 sm:p-6"
      >
        <div class="flex items-start gap-3.5 border-b border-default/80 pb-4">
          <div class="glass-well flex size-10 shrink-0 items-center justify-center rounded-xl border text-primary dark:text-primary-300">
            <Icon
              :name="entry.group.icon"
              aria-hidden="true"
              class="size-5"
            />
          </div>
          <div class="min-w-0 flex-1">
            <div class="flex items-baseline justify-between gap-2">
              <h3 class="flex items-baseline gap-2 text-lg font-semibold text-highlighted">
                <span class="font-mono text-xs font-normal text-muted">{{ entry.index }}</span>
                <span>{{ entry.group.name }}</span>
              </h3>
              <span class="font-mono text-xs text-muted">
                {{ entry.items.length }} {{ entry.items.length === 1 ? 'tool' : 'tools' }}
              </span>
            </div>
            <p class="mt-1 text-sm text-toned">
              {{ entry.group.blurb }}
            </p>
          </div>
        </div>

        <ul class="mt-3 space-y-1">
          <li
            v-for="tool in entry.items"
            :key="tool.slug"
          >
            <NuxtLink
              :to="`/tools/${tool.slug}`"
              class="glass-interactive group flex min-h-12 items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span class="min-w-0 flex-1">
                <span class="block text-base font-medium text-primary dark:text-primary-300 group-hover:text-highlighted">
                  {{ tool.name }}
                </span>
                <span class="mt-0.5 block text-sm text-toned">
                  {{ tool.tagline }}
                </span>
              </span>
            </NuxtLink>
          </li>
        </ul>
      </section>
    </div>

    <!-- Detailed asymmetric specification layout for the /tools directory -->
    <div
      v-else
      class="space-y-8 sm:space-y-10"
    >
      <section
        v-for="entry in filteredGroups"
        :id="entry.group.id"
        :key="entry.group.id"
        :aria-label="entry.group.name"
        class="scroll-mt-24 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-8"
      >
        <div class="lg:col-span-4">
          <div class="glass-soft rounded-xl border p-5 lg:sticky lg:top-24">
            <div class="flex items-center gap-3">
              <div class="glass-well flex size-10 shrink-0 items-center justify-center rounded-xl border text-primary dark:text-primary-300">
                <Icon
                  :name="entry.group.icon"
                  aria-hidden="true"
                  class="size-5"
                />
              </div>
              <div>
                <span class="font-mono text-xs text-muted">{{ entry.index }}</span>
                <h2 class="text-xl font-semibold leading-tight text-highlighted">
                  {{ entry.group.name }}
                </h2>
              </div>
            </div>
            <p class="mt-3 text-sm leading-relaxed text-toned">
              {{ entry.group.blurb }}
            </p>
            <p class="mt-4 border-t border-default/80 pt-3 font-mono text-xs text-muted">
              {{ entry.items.length }} {{ entry.items.length === 1 ? 'tool' : 'tools' }} in this group
            </p>
          </div>
        </div>

        <div class="lg:col-span-8">
          <ul class="glass-panel space-y-1.5 rounded-xl border p-2.5 sm:p-3">
            <li
              v-for="tool in entry.items"
              :key="tool.slug"
            >
              <NuxtLink
                :to="`/tools/${tool.slug}`"
                class="glass-interactive group flex min-h-14 items-start gap-4 rounded-xl border border-transparent px-4 py-3.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span class="min-w-0 flex-1">
                  <span class="block text-base font-semibold text-primary dark:text-primary-300 group-hover:text-highlighted">
                    {{ tool.name }}
                  </span>
                  <span class="mt-1 block text-sm leading-relaxed text-toned">
                    {{ tool.description }}
                  </span>
                </span>
              </NuxtLink>
            </li>
          </ul>
        </div>
      </section>
    </div>
  </div>
</template>
