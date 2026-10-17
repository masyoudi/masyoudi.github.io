<script setup lang="ts">
import { formatJson, getJsonError } from '~/utils/tools/json-formatter';
import { copyToClipboard, readFromClipboard } from '~/utils/clipboard';
import { downloadTextFile, readUploadedTextFile } from '~/utils/tools/download';

const sampleJson = '{"name":"Ada Lovelace","id":42,"active":true,"tags":["math","engines"],"address":{"city":"London","zip":"E1 6AN"}}';

const input = ref('');
const indentChoice = ref<'2' | '4' | 'tab' | 'compact'>('2');
const sortKeys = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

const indentItems = [
  { label: '2 spaces', value: '2' },
  { label: '4 spaces', value: '4' },
  { label: 'Tab', value: 'tab' },
  { label: 'Compact', value: 'compact' }
];

const hasInput = computed(() => input.value.trim() !== '');

const error = computed(() => (hasInput.value ? getJsonError(input.value) : null));
const hasError = computed(() => (error.value ? error.value.message !== '' : false));

const result = computed(() => {
  if (!hasInput.value || hasError.value) {
    return null;
  }
  const indent = indentChoice.value === 'compact'
    ? 0
    : indentChoice.value === 'tab' ? 'tab' as const : Number(indentChoice.value);
  return formatJson(input.value, { indent, sortKeys: sortKeys.value });
});

const resultCode = computed(() => (result.value ? result.value.formatted : ''));
const resultLines = computed(() => (result.value ? result.value.lines : 0));

function loadSample() {
  input.value = sampleJson;
}

function clearAll() {
  input.value = '';
}

async function pasteFromClipboard() {
  const text = await readFromClipboard();
  if (text !== null) {
    input.value = text;
  }
}

function openFilePicker() {
  fileInput.value?.click();
}

function onFileChosen(event: Event) {
  readUploadedTextFile(event, (text) => {
    input.value = text;
  });
}

async function copyOutput() {
  await copyToClipboard(resultCode.value, 'Formatted JSON');
}

function downloadOutput() {
  if (resultCode.value === '') {
    return;
  }
  downloadTextFile('formatted.json', resultCode.value, 'application/json;charset=utf-8');
}

const limits = [
  'Duplicate keys keep the last value, matching how the browser JSON parser behaves. Check the source when you see this.',
  'Numbers beyond the safe integer range can lose precision during parsing. Keep such values as strings when exactness matters.',
  'Sort keys orders object keys alphabetically at every level. Array order is left alone, because order is data there.'
];

const faqItems = [
  {
    label: 'Is my JSON uploaded anywhere?',
    content: 'No. Formatting runs in this page with JavaScript in your browser. Closing the tab removes your input.'
  },
  {
    label: 'What does Sort keys do?',
    content: 'It orders object keys alphabetically at every nesting level. Arrays keep their original order, since order is data there.'
  },
  {
    label: 'What happens with duplicate keys?',
    content: 'The last value wins, exactly as the browser JSON parser behaves. The tool does not invent a merge; check your source when you see this.'
  },
  {
    label: 'Can very large numbers change?',
    content: 'Yes, numbers beyond the safe integer range can lose precision during parsing. That is a JSON limitation, not a tool bug; keep such values as strings when exactness matters.'
  },
  {
    label: 'How do I read the error position?',
    content: 'The message names a character position, and the tool converts it to a line, a column, and the offending line so you can jump straight to it.'
  }
];
</script>

<template>
  <ToolPage
    title="JSON Formatter"
    intro="Validate and pretty-print a JSON document. Errors point at the exact line, and everything runs in your browser."
    :limits="limits"
    :faq="faqItems"
  >
    <UCard
      variant="outline"
      class="mt-2"
    >
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <UFormField label="Indentation">
          <USelect
            v-model="indentChoice"
            :items="indentItems"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Options">
          <div class="flex h-10 items-center">
            <UCheckbox
              v-model="sortKeys"
              label="Sort keys alphabetically"
            />
          </div>
        </UFormField>
      </div>
    </UCard>

    <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section aria-label="JSON input">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label
            for="json-input"
            class="text-sm font-medium text-highlighted"
          >
            JSON input
          </label>
          <div class="flex flex-wrap items-center gap-1.5">
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:file-bold"
              label="Example"
              class="min-h-8.5 px-2.5"
              @click="loadSample"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:clipboard-bold"
              label="Paste"
              class="min-h-8.5 px-2.5"
              @click="pasteFromClipboard"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:upload-simple-bold"
              label="Upload .json"
              class="min-h-8.5 px-2.5"
              @click="openFilePicker"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:x-bold"
              label="Clear"
              class="min-h-8.5 px-2.5"
              @click="clearAll"
            />
            <input
              ref="fileInput"
              type="file"
              accept=".json,application/json"
              class="sr-only"
              tabindex="-1"
              aria-hidden="true"
              @change="onFileChosen"
            >
          </div>
        </div>
        <UTextarea
          id="json-input"
          v-model="input"
          :rows="16"
          :spellcheck="false"
          placeholder="Paste JSON here, for example {&quot;id&quot;: 1}"
          :ui="{ base: 'min-h-96 max-h-[32rem] font-mono text-sm leading-relaxed' }"
          class="w-full font-mono"
        />
        <UAlert
          v-if="error && error.message"
          color="error"
          variant="soft"
          icon="ph:x-circle-bold"
          title="Invalid JSON"
          :description="error.message"
          class="mt-2 font-mono"
        />
        <p
          v-if="error && error.line !== null"
          class="mt-2 font-mono text-sm text-toned"
        >
          Line {{ error.line }}, column {{ error.column }}:
        </p>
        <pre
          v-if="error && error.snippet"
          class="mt-1 overflow-auto rounded-lg border border-danger/40 bg-danger/5 p-3 font-mono text-sm text-default"
        ><code>{{ error.snippet }}</code></pre>
      </section>

      <section aria-label="Formatted output">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-baseline gap-2.5">
            <h2 class="text-sm font-medium text-highlighted">
              Formatted output
            </h2>
            <p
              v-if="resultLines > 0"
              class="font-mono text-xs text-muted"
            >
              Valid JSON, {{ resultLines }} {{ resultLines === 1 ? 'line' : 'lines' }}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <UButton
              color="primary"
              size="sm"
              icon="ph:copy-simple-bold"
              label="Copy"
              class="min-h-8.5 px-3"
              :disabled="resultCode === ''"
              @click="copyOutput"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:file-bold"
              label="Download .json"
              class="min-h-8.5 px-2.5"
              :disabled="resultCode === ''"
              @click="downloadOutput"
            />
          </div>
        </div>
        <div
          v-if="!hasInput"
          class="flex min-h-96 items-center justify-center rounded-xl border border-dashed border-accented bg-elevated/40 p-6 text-center text-sm text-muted"
        >
          <p>Paste JSON on the left to format it here.</p>
        </div>
        <div
          v-else-if="hasError"
          class="flex min-h-96 items-center justify-center rounded-xl border border-dashed border-accented bg-elevated/40 p-6 text-center text-sm text-muted"
        >
          <p>Fix the JSON syntax error on the left to format the document.</p>
        </div>
        <CodeBlock
          v-else-if="resultCode"
          :code="resultCode"
          lang="json"
        />
      </section>
    </div>
  </ToolPage>
</template>
