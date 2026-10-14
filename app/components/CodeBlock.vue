<script setup lang="ts">
import { highlightCode } from '~/utils/tools/highlight';

const props = defineProps<{
  code: string;
  lang: string;
}>();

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
</script>

<template>
  <div
    v-if="isLoading"
    class="min-h-96 space-y-2.5 rounded-xl border border-muted bg-elevated p-4"
    aria-label="Highlighting code"
  >
    <USkeleton class="h-4 w-11/12" />
    <USkeleton class="h-4 w-full" />
    <USkeleton class="h-4 w-10/12" />
    <USkeleton class="h-4 w-full" />
    <USkeleton class="h-4 w-9/12" />
    <USkeleton class="h-4 w-full" />
  </div>
  <pre
    v-else-if="hasFailed"
    class="max-h-[32rem] min-h-96 overflow-auto rounded-xl border border-muted bg-elevated p-4 font-mono text-sm leading-relaxed text-default"
  ><code>{{ code }}</code></pre>
  <!-- `html` is generated locally by Shiki from escaped tokens, never raw user markup. -->
  <!-- eslint-disable vue/no-v-html -->
  <div
    v-else
    class="codeblock max-h-[32rem] min-h-96 overflow-auto rounded-xl border border-muted bg-elevated p-4 font-mono text-sm leading-relaxed"
    v-html="html"
  />
  <!-- eslint-enable vue/no-v-html -->
</template>
