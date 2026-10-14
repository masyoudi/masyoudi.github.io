<script setup lang="ts">
import { formatJson, getJsonError } from '~/utils/tools/json-formatter';
import { copyToClipboard } from '~/utils/tools/clipboard';
import { downloadTextFile } from '~/utils/tools/download';

const sampleJson = '{"name":"Ada Lovelace","id":42,"active":true,"tags":["math","engines"],"address":{"city":"London","zip":"E1 6AN"}}';

const input = ref('');
const indentChoice = ref<'2' | '4' | 'tab' | 'compact'>('2');
const sortKeys = ref(false);
const notice = ref('');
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
  notice.value = 'Sample JSON loaded.';
}

function clearAll() {
  input.value = '';
  notice.value = 'Input cleared.';
}

async function pasteFromClipboard() {
  try {
    const text = await navigator.clipboard.readText();
    if (text.trim() === '') {
      notice.value = 'Clipboard is empty.';
      return;
    }
    input.value = text;
    notice.value = 'Pasted from clipboard.';
  }
  catch {
    notice.value = 'Clipboard access was denied. Paste with Ctrl+V instead.';
  }
}

function openFilePicker() {
  fileInput.value?.click();
}

function onFileChosen(event: Event) {
  const files = (event.target as HTMLInputElement).files;
  if (!files || files.length === 0) {
    return;
  }
  const file = files[0] as File;
  const reader = new FileReader();
  reader.onload = () => {
    input.value = typeof reader.result === 'string' ? reader.result : '';
    notice.value = `Loaded ${file.name}.`;
  };
  reader.onerror = () => {
    notice.value = `Could not read ${file.name}.`;
  };
  reader.readAsText(file);
  (event.target as HTMLInputElement).value = '';
}

async function copyOutput() {
  await copyToClipboard(resultCode.value, 'Formatted JSON');
}

function downloadOutput() {
  if (resultCode.value === '') {
    return;
  }
  downloadTextFile('formatted.json', resultCode.value, 'application/json;charset=utf-8');
  notice.value = 'Downloaded formatted.json.';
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
    :notice="notice"
    :limits="limits"
    :faq="faqItems"
  >
    <div class="mt-2 flex flex-wrap gap-2">
      <UButton
        variant="outline"
        color="neutral"
        icon="ph:file-bold"
        label="Load example"
        @click="loadSample"
      />
      <UButton
        variant="outline"
        color="neutral"
        icon="ph:clipboard-bold"
        label="Paste"
        @click="pasteFromClipboard"
      />
      <UButton
        variant="outline"
        color="neutral"
        icon="ph:upload-simple-bold"
        label="Upload .json"
        @click="openFilePicker"
      />
      <UButton
        variant="outline"
        color="neutral"
        icon="ph:x-bold"
        label="Clear"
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

    <UCard
      variant="outline"
      class="mt-6"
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
        <UFormField label="JSON input">
          <UTextarea
            id="json-input"
            v-model="input"
            :rows="16"
            :spellcheck="false"
            placeholder="Paste JSON here, for example {&quot;id&quot;: 1}"
            class="w-full font-mono"
          />
        </UFormField>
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
        <div class="mb-1.5 flex h-6 items-center justify-between">
          <h2 class="text-sm font-medium text-toned">
            Formatted output
          </h2>
          <p
            v-if="resultLines > 0"
            class="text-xs text-muted"
          >
            Valid JSON, {{ resultLines }} {{ resultLines === 1 ? 'line' : 'lines' }}
          </p>
        </div>
        <div
          v-if="!hasInput"
          class="flex min-h-96 items-center justify-center rounded-xl border border-dashed border-muted p-6 text-center text-sm text-muted"
        >
          <p>Paste JSON on the left to format it here.</p>
        </div>
        <CodeBlock
          v-else-if="resultCode"
          :code="resultCode"
          lang="json"
        />
      </section>
    </div>

    <div class="mt-4 flex flex-wrap gap-2">
      <UButton
        color="primary"
        icon="ph:copy-simple-bold"
        label="Copy formatted JSON"
        :disabled="resultCode === ''"
        @click="copyOutput"
      />
      <UButton
        variant="outline"
        color="neutral"
        icon="ph:file-bold"
        label="Download .json file"
        :disabled="resultCode === ''"
        @click="downloadOutput"
      />
    </div>
  </ToolPage>
</template>
