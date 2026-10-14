<script setup lang="ts">
import { toolGroups, toolsInGroup } from '~/utils/tools/tools';

defineProps<{
  detailed: boolean;
}>();
</script>

<template>
  <div>
    <section
      v-for="(group, gi) in toolGroups"
      :id="group.id"
      :key="group.id"
      :aria-label="group.name"
      class="mt-10 scroll-mt-20 first:mt-0"
    >
      <h2 class="flex items-baseline gap-3 text-lg font-semibold text-highlighted">
        <span class="font-mono text-sm font-normal text-muted">{{ String(gi + 1).padStart(2, '0') }}</span>
        {{ group.name }}
      </h2>
      <p
        v-if="detailed"
        class="mt-1 text-sm text-muted"
      >
        {{ group.blurb }}
      </p>
      <ul class="mt-4 divide-y divide-muted border-y border-muted">
        <li
          v-for="tool in toolsInGroup(group.id)"
          :key="tool.slug"
        >
          <NuxtLink
            :to="`/tools/${tool.slug}`"
            class="group flex items-center gap-4 py-4 px-3 -mx-3 rounded-lg hover:ring-1 hover:ring-inset hover:ring-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span class="min-w-0 flex-1">
              <span class="text-base font-medium text-primary dark:text-primary-300">{{ tool.name }}</span>
              <span
                v-if="detailed"
                class="mt-1 block text-sm leading-relaxed text-toned"
              >{{ tool.description }}</span>
              <span
                v-else
                class="mt-0.5 block text-sm text-muted"
              >{{ tool.tagline }}</span>
            </span>
            <Icon
              name="ph:arrow-right-bold"
              aria-hidden="true"
              class="shrink-0 text-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            />
          </NuxtLink>
        </li>
      </ul>
    </section>
  </div>
</template>
