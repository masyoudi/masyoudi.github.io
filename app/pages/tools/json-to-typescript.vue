<script setup lang="ts">
import { convertJsonToTs } from '~/utils/tools/json-to-ts';
import { copyToClipboard, readFromClipboard } from '~/utils/clipboard';
import { downloadTextFile, readUploadedTextFile } from '~/utils/tools/download';

const sampleJson = `{
  "id": 42,
  "name": "Ada Lovelace",
  "active": true,
  "nickname": null,
  "tags": [],
  "address": {
    "city": "London",
    "zip": "E1 6AN"
  },
  "scores": [10, 9.5, "pending"]
}`;

const input = ref('');
const style = ref<'interface' | 'type'>('interface');
const rootName = ref('Root');
const indentSize = ref(2);
const useExport = ref(true);
const useReadonly = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

const styleItems = [
  { label: 'interface', value: 'interface' },
  { label: 'type', value: 'type' }
];

const indentItems = [
  { label: '2 spaces', value: 2 },
  { label: '4 spaces', value: 4 }
];

const hasInput = computed(() => input.value.trim() !== '');

const result = computed(() => {
  if (!hasInput.value) {
    return null;
  }
  try {
    return {
      ok: true as const,
      ...convertJsonToTs(input.value, {
        rootName: rootName.value,
        useInterfaces: style.value === 'interface',
        useExport: useExport.value,
        indentSize: indentSize.value,
        useReadonly: useReadonly.value
      })
    };
  }
  catch {
    return null;
  }
});

const parseError = computed(() => {
  if (!hasInput.value) {
    return '';
  }
  try {
    JSON.parse(input.value);
    return '';
  }
  catch (err) {
    return err instanceof Error ? err.message : 'Invalid JSON input.';
  }
});

const resultCode = computed(() => (result.value && result.value.ok ? result.value.code : ''));
const declarations = computed(() => (result.value && result.value.ok ? result.value.declarations : 0));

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
  await copyToClipboard(resultCode.value, 'TypeScript');
}

function downloadOutput() {
  if (resultCode.value === '') {
    return;
  }
  const safe = rootName.value.trim().replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'root';
  downloadTextFile(`${safe}.ts`, resultCode.value);
}

const limits = [
  'One sample cannot prove a field is optional, so every property is generated as required. Remove the ones callers may omit.',
  'Empty arrays become unknown[] and null stays null. The sample carries no more information than that, so the converter will not guess.',
  'Nested objects become separate named interfaces. Rename them to match your domain before shipping.'
];

const faqItems = [
  {
    label: 'Is my JSON uploaded anywhere?',
    content: 'No. Conversion runs in this page with JavaScript in your browser. Closing the tab removes your input.'
  },
  {
    label: 'Why did an empty array become unknown[]?',
    content: 'An empty sample carries no item type, so the converter refuses to guess. Paste an array with at least one item to get a precise type.'
  },
  {
    label: 'How are null values handled?',
    content: 'A null sample becomes the null type, and a mix such as string and null becomes string | null. The converter keeps what the sample proves.'
  },
  {
    label: 'Why are all properties required?',
    content: 'One sample cannot prove a property is optional, so every property is required. Remove the ones callers may omit, or add ? where your API allows it.'
  },
  {
    label: 'What happens with a root-level array?',
    content: 'You get an item interface plus a root array type, for example type Root = User[] alongside interface User.'
  }
];
</script>

<template>
  <ToolPage
    title="JSON to TypeScript"
    intro="Paste a JSON sample and get declarations you can drop into your project. Conversion runs in your browser, so your data never leaves this page."
    :limits="limits"
    :faq="faqItems"
  >
    <UCard
      variant="outline"
      class="mt-2"
    >
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <UFormField label="Declaration style">
          <USelect
            v-model="style"
            :items="styleItems"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Root name">
          <UInput
            v-model="rootName"
            placeholder="Root"
            class="w-full font-mono"
          />
        </UFormField>
        <UFormField label="Indentation">
          <USelect
            v-model="indentSize"
            :items="indentItems"
            class="w-full"
          />
        </UFormField>
        <UFormField label="Modifiers">
          <div class="flex h-10 items-center gap-5">
            <UCheckbox
              v-model="useExport"
              label="export"
            />
            <UCheckbox
              v-model="useReadonly"
              label="readonly"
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
          v-if="parseError"
          color="error"
          variant="soft"
          icon="ph:x-circle-bold"
          title="Invalid JSON"
          :description="parseError"
          class="mt-2 font-mono"
        />
      </section>

      <section aria-label="TypeScript output">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-baseline gap-2.5">
            <h2 class="text-sm font-medium text-highlighted">
              TypeScript output
            </h2>
            <p
              v-if="declarations > 0"
              class="font-mono text-xs text-muted"
            >
              {{ declarations }} {{ declarations === 1 ? 'declaration' : 'declarations' }}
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
              label="Download .ts"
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
          <p>Paste JSON on the left to generate TypeScript here.</p>
        </div>
        <div
          v-else-if="parseError"
          class="flex min-h-96 items-center justify-center rounded-xl border border-dashed border-accented bg-elevated/40 p-6 text-center text-sm text-muted"
        >
          <p>Fix the JSON syntax error on the left to see TypeScript declarations.</p>
        </div>
        <CodeBlock
          v-else-if="resultCode"
          :code="resultCode"
          lang="typescript"
        />
      </section>
    </div>
  </ToolPage>
</template>
