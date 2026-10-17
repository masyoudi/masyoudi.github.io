<script setup lang="ts">
import { highlightCode } from '~/utils/tools/highlight';

const props = withDefaults(defineProps<{
  code: string;
  lang: string;
  compact?: boolean;
}>(), {
  compact: false
});

const html = ref('');
const isLoading = ref(true);
const hasFailed = ref(false);
let runId = 0;

watch(
  () => [props.code, props.lang],
  async () => {
    if (!import.meta.client) {
      return;
    }
    const current = (runId += 1);
    isLoading.value = true;
    hasFailed.value = false;
    try {
      const highlighted = await highlightCode(props.code, props.lang);
      if (current !== runId) {
        return;
      }
      html.value = highlighted;
    }
    catch {
      if (current !== runId) {
        return;
      }
      hasFailed.value = true;
    }
    finally {
      if (current === runId) {
        isLoading.value = false;
      }
    }
  },
  {
    immediate: true
  }
);

const heightClass = computed(() => (props.compact ? 'min-h-40 max-h-80' : 'min-h-96 max-h-[32rem]'));
</script>

<template>
  <div
    v-if="isLoading"
    :class="heightClass"
    class="space-y-2.5 rounded-xl border border-default bg-elevated p-4"
    aria-label="Highlighting code"
  >
    <USkeleton class="h-4 w-11/12" />
    <USkeleton class="h-4 w-full" />
    <USkeleton class="h-4 w-10/12" />
    <USkeleton
      v-if="!compact"
      class="h-4 w-full"
    />
    <USkeleton
      v-if="!compact"
      class="h-4 w-9/12"
    />
    <USkeleton
      v-if="!compact"
      class="h-4 w-full"
    />
  </div>
  <pre
    v-else-if="hasFailed"
    :class="heightClass"
    class="overflow-auto rounded-xl border border-default bg-elevated p-4 font-mono text-sm leading-relaxed text-default"
  ><code>{{ code }}</code></pre>
  <div
    v-else
    v-html-safe="html"
    :class="heightClass"
    class="codeblock overflow-auto rounded-xl border border-default bg-elevated p-4 font-mono text-sm leading-relaxed"
  />
</template>
