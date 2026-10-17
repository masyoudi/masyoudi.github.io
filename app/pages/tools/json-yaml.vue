<script setup lang="ts">
import { YamlConvertError, jsonToYaml, yamlToJson } from '~/utils/tools/json-yaml';
import { copyToClipboard, readFromClipboard } from '~/utils/clipboard';
import { downloadTextFile, readUploadedTextFile } from '~/utils/tools/download';

const sampleJson = '{"name":"Ada","active":true,"tags":["yaml","json"],"address":{"city":"London"}}';

const sampleYaml = [
  'name: Ada',
  'active: true',
  'tags:',
  '  - yaml',
  '  - json',
  '---',
  'name: Grace',
  'active: false'
].join('\n');

const direction = ref<'jsonToYaml' | 'yamlToJson'>('jsonToYaml');
const indentChoice = ref<2 | 4>(2);
const input = ref('');
const fileInput = ref<HTMLInputElement | null>(null);

const directionItems = [
  { label: 'JSON to YAML', value: 'jsonToYaml' },
  { label: 'YAML to JSON', value: 'yamlToJson' }
];

const indentItems = [
  { label: '2 spaces', value: 2 },
  { label: '4 spaces', value: 4 }
];

const isJsonToYaml = computed(() => direction.value === 'jsonToYaml');
const hasInput = computed(() => input.value.trim() !== '');

const result = computed(() => {
  if (!hasInput.value) {
    return null;
  }
  try {
    if (isJsonToYaml.value) {
      const converted = jsonToYaml(input.value, indentChoice.value);
      return { ok: true as const, output: converted.output, meta: '1 document' };
    }
    const converted = yamlToJson(input.value);
    return { ok: true as const, output: converted.output, meta: `${converted.documents} ${converted.documents === 1 ? 'document' : 'documents'}` };
  }
  catch (err) {
    if (err instanceof YamlConvertError) {
      return { ok: false as const, message: err.message, line: err.line, column: err.column, snippet: err.snippet, doc: err.doc };
    }
    return { ok: false as const, message: err instanceof Error ? err.message : 'Could not convert this input.', line: null, column: null, snippet: null, doc: null };
  }
});

const output = computed(() => (result.value && result.value.ok ? result.value.output : ''));
const outputMeta = computed(() => (result.value && result.value.ok ? result.value.meta : ''));
const failure = computed(() => (result.value && !result.value.ok ? result.value : null));

function loadSample() {
  input.value = isJsonToYaml.value ? sampleJson : sampleYaml;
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
  await copyToClipboard(output.value, 'Output');
}

function downloadOutput() {
  if (output.value === '') {
    return;
  }
  const filename = isJsonToYaml.value ? 'converted.yaml' : 'converted.json';
  downloadTextFile(filename, output.value, isJsonToYaml.value ? 'text/yaml;charset=utf-8' : 'application/json;charset=utf-8');
}

const jsonToYamlLimits = [
  'JSON becomes a single YAML document. A JSON array becomes a block sequence, not multiple documents.',
  'Only 2 or 4 space indentation. Tabs are illegal in YAML and are rejected by the parser.',
  'This is YAML 1.2. Old 1.1 quirks like yes, no, on, and off as booleans do not apply.'
];

const yamlToJsonLimits = [
  'Multiple documents separated by --- become a JSON array, in file order.',
  'Only 2 or 4 space indentation on output. Tabs are illegal in YAML and are rejected by the parser.',
  'Duplicate keys and huge numbers follow the parser: last key wins, precision may be lost. Keep such values as strings when exactness matters.'
];

const faqItems = [
  {
    label: 'Is my text uploaded anywhere?',
    content: 'No. Conversion runs in this page with JavaScript in your browser. Closing the tab removes your input.'
  },
  {
    label: 'Why did my documents become an array?',
    content: 'YAML allows several documents in one file separated by ---, while JSON has a single root. An array preserves every document without dropping any.'
  },
  {
    label: 'Why are tabs rejected?',
    content: 'The YAML specification forbids tabs for indentation because they are visually ambiguous. Replace them with spaces before pasting.'
  },
  {
    label: 'Why is on parsed as a string?',
    content: 'This tool follows YAML 1.2, where only true and false are booleans. The old 1.1 habit of reading yes, no, on, and off as booleans caused real outages, so it stays off.'
  },
  {
    label: 'How do I read the error position?',
    content: 'The message names a line and column, and the tool shows the offending line. For multi-document input it also names which document failed.'
  }
];
</script>

<template>
  <ToolPage
    title="JSON and YAML"
    intro="Convert JSON to YAML and back, including multi-document files. Errors point at the exact line, and everything runs in your browser."
    :limits="isJsonToYaml ? jsonToYamlLimits : yamlToJsonLimits"
    :faq="faqItems"
  >
    <UCard
      variant="outline"
      class="mt-2"
    >
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <UFormField label="Direction">
          <USelect
            v-model="direction"
            :items="directionItems"
            class="w-full"
          />
        </UFormField>
        <UFormField
          v-if="isJsonToYaml"
          label="Indentation"
        >
          <USelect
            v-model="indentChoice"
            :items="indentItems"
            class="w-full"
          />
        </UFormField>
      </div>
    </UCard>

    <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section :aria-label="isJsonToYaml ? 'JSON input' : 'YAML input'">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label
            for="yaml-input"
            class="text-sm font-medium text-highlighted"
          >
            {{ isJsonToYaml ? 'JSON input' : 'YAML input' }}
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
              label="Upload"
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
              :disabled="!hasInput"
              @click="clearAll"
            />
            <input
              ref="fileInput"
              type="file"
              accept=".json,.yaml,.yml,.txt"
              class="sr-only"
              tabindex="-1"
              aria-hidden="true"
              @change="onFileChosen"
            >
          </div>
        </div>
        <UTextarea
          id="yaml-input"
          v-model="input"
          :rows="16"
          :spellcheck="false"
          :placeholder="isJsonToYaml ? 'Paste JSON here' : 'Paste YAML here'"
          class="w-full font-mono"
          :ui="{ base: 'min-h-96 max-h-[32rem] font-mono text-sm leading-relaxed' }"
        />
        <UAlert
          v-if="failure"
          color="error"
          variant="soft"
          icon="ph:x-circle-bold"
          title="Cannot convert"
          :description="failure.message"
          class="mt-2 font-mono"
        />
        <p
          v-if="failure && failure.line !== null"
          class="mt-2 font-mono text-sm text-toned"
        >
          {{ failure.doc !== null ? `Document ${failure.doc}, line` : 'Line' }} {{ failure.line }}, column {{ failure.column }}:
        </p>
        <pre
          v-if="failure && failure.snippet"
          class="mt-1 overflow-auto rounded-lg border border-danger/40 bg-danger/5 p-3 font-mono text-sm text-default"
        ><code>{{ failure.snippet }}</code></pre>
      </section>

      <section :aria-label="isJsonToYaml ? 'YAML output' : 'JSON output'">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <h2 class="text-sm font-medium text-highlighted">
              {{ isJsonToYaml ? 'YAML output' : 'JSON output' }}
            </h2>
            <span
              v-if="outputMeta !== ''"
              class="rounded-md bg-elevated px-2 py-0.5 font-mono text-xs text-muted"
            >
              {{ outputMeta }}
            </span>
          </div>
          <div class="flex flex-wrap items-center gap-1.5">
            <UButton
              color="primary"
              size="sm"
              icon="ph:copy-simple-bold"
              label="Copy"
              class="min-h-8.5 px-3"
              :disabled="output === ''"
              @click="copyOutput"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:download-simple-bold"
              :label="`Download ${isJsonToYaml ? '.yaml' : '.json'}`"
              class="min-h-8.5 px-2.5"
              :disabled="output === ''"
              @click="downloadOutput"
            />
          </div>
        </div>
        <div
          v-if="!hasInput"
          class="flex min-h-96 items-center justify-center rounded-xl border border-dashed border-accented bg-elevated/40 p-6 text-center text-sm text-muted"
        >
          <p>{{ isJsonToYaml ? 'Paste JSON on the left to convert it here.' : 'Paste YAML on the left to convert it here.' }}</p>
        </div>
        <CodeBlock
          v-else-if="output"
          :code="output"
          :lang="isJsonToYaml ? 'yaml' : 'json'"
        />
        <div
          v-else
          class="flex min-h-96 items-center justify-center rounded-xl border border-dashed border-accented bg-elevated/40 p-6 text-center text-sm text-muted"
        >
          <p>Fix the syntax error on the left to generate output.</p>
        </div>
      </section>
    </div>
  </ToolPage>
</template>
