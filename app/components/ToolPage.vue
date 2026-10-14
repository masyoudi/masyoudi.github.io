<script setup lang="ts">
import { useId } from 'vue';
import type { AccordionItem } from '@nuxt/ui';

const props = defineProps<{
  title: string;
  intro: string;
  notice?: string;
  limits?: string[];
  faq: AccordionItem[];
}>();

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
      :items="[{ label: 'Tools', to: '/tools' }, { label: title }]"
      class="mb-4"
    />
    <h1 class="text-balance text-3xl font-semibold tracking-tight text-highlighted">
      {{ title }}
    </h1>
    <p class="mt-4 text-base leading-relaxed text-pretty text-toned">
      {{ intro }}
    </p>

    <div
      role="status"
      aria-live="polite"
      class="mt-4 min-h-6 text-sm text-toned"
    >
      {{ notice }}
    </div>

    <slot />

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
