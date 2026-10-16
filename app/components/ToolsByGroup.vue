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
      class="glass-soft rounded-xl border border-dashed border-accented p-8 text-center"
    >
      <p class="text-base font-medium text-highlighted">
        No tools match "{{ props.query.trim() }}"
      </p>
      <p class="mt-1 text-sm text-toned">
        Try a different keyword such as JSON, Base64, regex, or image, or reset the filter to see all tools.
      </p>
      <div class="mt-4 flex justify-center">
        <UButton
          color="neutral"
          variant="outline"
          size="md"
          label="Reset filter"
          class="min-h-8.5 px-4"
          @click="emit('reset')"
        />
      </div>
    </div>

    <!-- Compact 2-column workbench grid for the Home page (RHYTHM 2) -->
    <div
      v-else-if="!detailed"
      class="grid grid-cols-1 gap-6 md:grid-cols-2 lg:gap-8"
    >
      <section
        v-for="entry in filteredGroups"
        :id="entry.group.id"
        :key="entry.group.id"
        :aria-label="entry.group.name"
        class="glass-soft scroll-mt-24 flex flex-col rounded-xl border border-default p-5 sm:p-6"
      >
        <div class="flex items-baseline justify-between gap-3">
          <h2 class="flex items-baseline gap-2.5 text-lg font-semibold text-highlighted">
            <span class="font-mono text-sm font-normal text-muted">{{ entry.index }}</span>
            <span>{{ entry.group.name }}</span>
          </h2>
          <span class="font-mono text-xs text-toned">
            {{ entry.items.length }} {{ entry.items.length === 1 ? 'tool' : 'tools' }}
          </span>
        </div>
        <p class="mt-1 text-sm text-toned">
          {{ entry.group.blurb }}
        </p>
        <ul class="mt-4 divide-y divide-default">
          <li
            v-for="tool in entry.items"
            :key="tool.slug"
          >
            <NuxtLink
              :to="`/tools/${tool.slug}`"
              class="group flex min-h-12 items-center gap-4 rounded-lg py-3 px-3 -mx-3 transition-colors hover:bg-elevated/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <span class="min-w-0 flex-1">
                <span class="block text-base font-medium text-primary dark:text-primary-300">
                  {{ tool.name }}
                </span>
                <span class="mt-0.5 block text-sm text-toned">
                  {{ tool.tagline }}
                </span>
              </span>
              <Icon
                name="ph:arrow-right-bold"
                aria-hidden="true"
                class="shrink-0 text-muted opacity-60 transition-opacity group-hover:text-highlighted group-hover:opacity-100 group-focus-visible:opacity-100"
              />
            </NuxtLink>
          </li>
        </ul>
      </section>
    </div>

    <!-- Detailed asymmetric specification layout for the /tools directory -->
    <div
      v-else
      class="divide-y divide-default"
    >
      <section
        v-for="entry in filteredGroups"
        :id="entry.group.id"
        :key="entry.group.id"
        :aria-label="entry.group.name"
        class="scroll-mt-24 grid grid-cols-1 gap-6 py-10 first:pt-0 last:pb-0 lg:grid-cols-12 lg:gap-10"
      >
        <div class="lg:col-span-4">
          <div class="lg:sticky lg:top-24">
            <div class="flex items-baseline gap-2.5">
              <span class="font-mono text-sm text-muted">{{ entry.index }}</span>
              <h2 class="text-xl font-semibold text-highlighted">
                {{ entry.group.name }}
              </h2>
            </div>
            <p class="mt-2 text-sm leading-relaxed text-toned">
              {{ entry.group.blurb }}
            </p>
            <p class="mt-3 font-mono text-xs text-muted">
              {{ entry.items.length }} {{ entry.items.length === 1 ? 'tool' : 'tools' }} in this group
            </p>
          </div>
        </div>

        <div class="lg:col-span-8">
          <ul class="glass-soft divide-y divide-default rounded-xl border border-default py-2 px-4 sm:px-5">
            <li
              v-for="tool in entry.items"
              :key="tool.slug"
            >
              <NuxtLink
                :to="`/tools/${tool.slug}`"
                class="group flex min-h-14 items-start justify-between gap-4 rounded-lg py-4 px-3 -mx-3 transition-colors hover:bg-elevated/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span class="min-w-0 flex-1">
                  <span class="flex flex-wrap items-baseline justify-between gap-2">
                    <span class="text-base font-semibold text-primary dark:text-primary-300">
                      {{ tool.name }}
                    </span>
                  </span>
                  <span class="mt-1.5 block text-sm leading-relaxed text-toned">
                    {{ tool.description }}
                  </span>
                </span>
                <Icon
                  name="ph:arrow-right-bold"
                  aria-hidden="true"
                  class="mt-1 shrink-0 text-muted opacity-60 transition-opacity group-hover:text-highlighted group-hover:opacity-100 group-focus-visible:opacity-100"
                />
              </NuxtLink>
            </li>
          </ul>
        </div>
      </section>
    </div>
  </div>
</template>
