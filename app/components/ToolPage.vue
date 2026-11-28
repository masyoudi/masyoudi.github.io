<script setup lang="ts">
import { useId } from 'vue';
import type { AccordionItem } from '@nuxt/ui';
import { toolGroups, tools, toolsInGroup } from '~/utils/tools/tools';

const props = defineProps<{
  title: string;
  intro: string;
  limits?: string[];
  faq: AccordionItem[];
}>();

const route = useRoute();

const currentTool = computed(() => {
  const cleanPath = route.path.replace(/\/+$/, '');
  return tools.find((tool) => `/tools/${tool.slug}` === cleanPath || tool.name === props.title) ?? null;
});

const currentGroup = computed(() => {
  if (!currentTool.value) {
    return null;
  }
  return toolGroups.find((group) => group.id === currentTool.value?.group) ?? null;
});

const siblingTools = computed(() => {
  if (!currentTool.value) {
    return [];
  }
  return toolsInGroup(currentTool.value.group);
});

const breadcrumbItems = computed(() => {
  if (currentGroup.value) {
    return [
      { label: 'Tools', to: '/tools' },
      { label: currentGroup.value.name, to: `/tools#${currentGroup.value.id}` },
      { label: props.title }
    ];
  }
  return [
    { label: 'Tools', to: '/tools' },
    { label: props.title }
  ];
});

// The shell owns page metadata, so a tool page cannot ship a title without a description.
useSeoMeta({
  title: () => props.title,
  description: () => props.intro,
  ogTitle: () => props.title,
  ogDescription: () => props.intro
});

const limitsId = `tool-limits-${useId()}`;
const faqId = `tool-faq-${useId()}`;
</script>

<template>
  <div>
    <!-- Frosted Glass Tool Header -->
    <header class="glass-panel glass-enter rounded-xl border p-5 sm:p-7">
      <UBreadcrumb
        aria-label="Breadcrumb"
        :items="breadcrumbItems"
      />

      <div class="mt-4 flex items-start gap-3.5">
        <div
          v-if="currentGroup"
          class="glass-well mt-0.5 hidden size-11 shrink-0 items-center justify-center rounded-xl border text-primary dark:text-primary-300 sm:flex"
        >
          <Icon
            :name="currentGroup.icon"
            aria-hidden="true"
            class="size-5"
          />
        </div>
        <div class="min-w-0 flex-1">
          <h1 class="text-balance text-2xl font-semibold tracking-tight text-highlighted sm:text-3xl">
            {{ title }}
          </h1>
          <p class="mt-2.5 max-w-3xl text-base leading-relaxed text-pretty text-toned">
            {{ intro }}
          </p>
        </div>
      </div>

      <nav
        v-if="currentGroup && siblingTools.length > 1"
        :aria-label="`${currentGroup.name} tools`"
        class="mt-5 flex flex-wrap items-center gap-1.5 border-t border-default/80 pt-4"
      >
        <span class="mr-1.5 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-muted">
          <Icon
            :name="currentGroup.icon"
            aria-hidden="true"
            class="size-3.5 text-primary dark:text-primary-300 sm:hidden"
          />
          {{ currentGroup.name }}:
        </span>
        <UButton
          v-for="item in siblingTools"
          :key="item.slug"
          :to="`/tools/${item.slug}`"
          :aria-current="item.slug === currentTool?.slug ? 'page' : undefined"
          size="sm"
          class="min-h-10 transition-colors"
          :color="item.slug === currentTool?.slug ? 'primary' : 'neutral'"
          :variant="item.slug === currentTool?.slug ? 'soft' : 'ghost'"
        >
          {{ item.name }}
        </UButton>
      </nav>
    </header>

    <!-- Tool Workspace -->
    <div class="mt-6 sm:mt-8">
      <slot />
    </div>

    <!-- Limits Callout -->
    <section
      v-if="limits?.length"
      :aria-labelledby="limitsId"
      class="glass-soft mt-10 rounded-xl border p-5 sm:p-6"
    >
      <h2
        :id="limitsId"
        class="flex items-center gap-2.5 text-sm font-semibold text-highlighted"
      >
        <span class="glass-well inline-flex size-7 items-center justify-center rounded-lg border text-primary dark:text-primary-300">
          <Icon
            name="ph:info-bold"
            aria-hidden="true"
            class="size-4"
          />
        </span>
        Limits
      </h2>
      <ul class="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-toned">
        <li
          v-for="limit in limits"
          :key="limit"
        >
          {{ limit }}
        </li>
      </ul>
    </section>

    <!-- FAQ Glass Card -->
    <section
      :aria-labelledby="faqId"
      class="glass-panel mt-6 rounded-xl border p-5 sm:p-6"
    >
      <h2
        :id="faqId"
        class="text-lg font-semibold text-highlighted"
      >
        Questions this tool actually gets
      </h2>
      <UAccordion
        :items="faq"
        class="mt-3"
      />
    </section>
  </div>
</template>
