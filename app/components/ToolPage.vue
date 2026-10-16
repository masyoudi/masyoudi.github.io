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
    <UBreadcrumb
      aria-label="Breadcrumb"
      :items="breadcrumbItems"
    />

    <h1 class="mt-4 text-balance text-3xl font-semibold tracking-tight text-highlighted">
      {{ title }}
    </h1>
    <p class="mt-3 max-w-3xl text-base leading-relaxed text-pretty text-toned">
      {{ intro }}
    </p>

    <nav
      v-if="currentGroup && siblingTools.length > 1"
      :aria-label="`${currentGroup.name} tools`"
      class="mt-5 flex flex-wrap items-center gap-1.5 border-t border-default py-2.5"
    >
      <span class="mr-1.5 font-mono text-xs font-medium tracking-wider text-muted uppercase">
        {{ currentGroup.name }}:
      </span>
      <UButton
        v-for="item in siblingTools"
        :key="item.slug"
        :to="`/tools/${item.slug}`"
        :aria-current="item.slug === currentTool?.slug ? 'page' : undefined"
        class="min-h-8.5 transition-colors"
        :color="item.slug === currentTool?.slug ? 'primary' : 'neutral'"
        :variant="item.slug === currentTool?.slug ? 'subtle' : 'link'"
      >
        {{ item.name }}
      </UButton>
    </nav>

    <div class="mt-6">
      <slot />
    </div>

    <section
      v-if="limits?.length"
      :aria-labelledby="limitsId"
      class="glass mt-10 rounded-xl border border-default p-4"
    >
      <h2
        :id="limitsId"
        class="flex items-center gap-2 text-sm font-semibold text-highlighted"
      >
        <Icon
          name="ph:info-bold"
          aria-hidden="true"
          class="text-secondary dark:text-secondary-300"
        />
        Limits
      </h2>
      <ul class="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-toned">
        <li
          v-for="limit in limits"
          :key="limit"
        >
          {{ limit }}
        </li>
      </ul>
    </section>

    <USeparator class="my-10" />

    <section :aria-labelledby="faqId">
      <h2
        :id="faqId"
        class="text-lg font-semibold text-highlighted"
      >
        Questions this tool actually gets
      </h2>
      <UAccordion
        :items="faq"
        class="mt-4"
      />
    </section>
  </div>
</template>
