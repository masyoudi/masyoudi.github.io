<script setup lang="ts">
import { toolGroups, tools, toolsInGroup } from '~/utils/tools/tools';

useSeoMeta({
  title: 'Small browser tools for everyday data chores',
  description: 'Small tools for everyday data chores. Paste data, get an answer, and nothing you paste leaves your browser.'
});
</script>

<template>
  <div class="space-y-12 sm:space-y-16">
    <!-- Frosted Glass Hero -->
    <section
      aria-label="Introduction"
      class="glass-panel glass-enter rounded-xl border p-6 sm:p-8 lg:p-10"
    >
      <div class="max-w-3xl">
        <h1 class="text-balance text-[clamp(2rem,4vw,3.15rem)] font-semibold leading-[1.12] tracking-tight text-highlighted">
          Small browser tools for everyday data chores.
        </h1>
        <p class="mt-4 max-w-2xl text-base leading-relaxed text-pretty text-toned sm:text-lg">
          Paste JSON, decode tokens, test patterns, or process images without uploading a single byte.
          All {{ tools.length }} utilities run locally in your browser and forget your data the moment you close the tab.
        </p>

        <div class="mt-7 flex flex-wrap items-center gap-3">
          <UButton
            to="/tools"
            color="primary"
            size="lg"
            :label="`Browse all ${tools.length} tools`"
            class="min-h-11 px-5"
          />
          <UButton
            to="#workbench"
            variant="outline"
            color="neutral"
            size="lg"
            label="Jump to categories"
            class="glass-soft min-h-11 px-5"
          />
        </div>
      </div>

      <dl class="mt-8 grid grid-cols-1 gap-3 border-t border-default/80 pt-6 sm:grid-cols-3">
        <div class="glass-well rounded-xl border px-4 py-3.5">
          <dt class="flex items-center gap-2 text-xs font-medium text-muted">
            <Icon
              name="solar:monitor-bold-duotone"
              aria-hidden="true"
              class="size-4.5 text-primary dark:text-primary-300"
            />
            Execution
          </dt>
          <dd class="mt-1 text-sm font-medium text-highlighted">
            100% in your browser
          </dd>
        </div>
        <div class="glass-well rounded-xl border px-4 py-3.5">
          <dt class="flex items-center gap-2 text-xs font-medium text-muted">
            <Icon
              name="solar:shield-check-bold-duotone"
              aria-hidden="true"
              class="size-4.5 text-primary dark:text-primary-300"
            />
            Privacy
          </dt>
          <dd class="mt-1 text-sm font-medium text-highlighted">
            No accounts or uploads
          </dd>
        </div>
        <div class="glass-well rounded-xl border px-4 py-3.5">
          <dt class="flex items-center gap-2 text-xs font-medium text-muted">
            <Icon
              name="solar:layers-minimalistic-bold-duotone"
              aria-hidden="true"
              class="size-4.5 text-primary dark:text-primary-300"
            />
            Toolkit
          </dt>
          <dd class="mt-1 text-sm font-medium text-highlighted">
            {{ tools.length }} tools in {{ toolGroups.length }} groups
          </dd>
        </div>
      </dl>
    </section>

    <!-- Categorized Workbench -->
    <section
      id="workbench"
      aria-label="Tools by category"
      class="scroll-mt-24 space-y-6"
    >
      <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 class="text-2xl font-semibold tracking-tight text-highlighted">
            Every tool, organized by job
          </h2>
          <p class="mt-1 text-sm text-toned">
            Pick a group to jump directly, or open any tool below.
          </p>
        </div>

        <nav
          aria-label="Category jump links"
          class="flex flex-wrap items-center gap-2"
        >
          <a
            v-for="group in toolGroups"
            :key="group.id"
            :href="`#${group.id}`"
            class="glass-soft glass-interactive inline-flex min-h-11 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium text-highlighted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <Icon
              :name="group.icon"
              aria-hidden="true"
              class="size-3.5 text-primary dark:text-primary-300"
            />
            <span>{{ group.name }}</span>
            <span class="font-mono text-muted">{{ toolsInGroup(group.id).length }}</span>
          </a>
        </nav>
      </div>

      <ToolsByGroup :detailed="false" />
    </section>
  </div>
</template>
