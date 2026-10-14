<script setup lang="ts">
import { goToJson, jsonToGo, listGoStructs } from '~/utils/tools/go-struct';
import { copyToClipboard } from '~/utils/tools/clipboard';
import { downloadTextFile } from '~/utils/tools/download';

const sampleJson = '{"id":42,"price":9.5,"name":"Ada","active":true,"tags":["math"],"address":{"city":"London"}}';

const sampleGo = [
  'type Address struct {',
  '  City string `json:"city"`',
  '  Zip  string `json:"zip,omitempty"`',
  '}',
  '',
  'type User struct {',
  '  ID     int       `json:"id"`',
  '  Name   string    // no tag, keeps field name',
  '  Secret string    `json:"-"`',
  '  Tags   []string  `json:"tags"`',
  '  Home   *Address  `json:"home"`',
  '  Address          // embedded',
  '}'
].join('\n');

const direction = ref<'jsonToGo' | 'goToJson'>('jsonToGo');
const rootName = ref('Root');
const rootStruct = ref('');
const input = ref('');
const notice = ref('');
const fileInput = ref<HTMLInputElement | null>(null);

const directionItems = [
  { label: 'JSON to Go struct', value: 'jsonToGo' },
  { label: 'Go struct to JSON', value: 'goToJson' }
];

const isJsonToGo = computed(() => direction.value === 'jsonToGo');
const hasInput = computed(() => input.value.trim() !== '');

const structNames = computed(() => {
  if (isJsonToGo.value || !hasInput.value) {
    return [] as string[];
  }
  try {
    return listGoStructs(input.value);
  }
  catch {
    return [] as string[];
  }
});

const structItems = computed(() => structNames.value.map((name) => ({ label: name, value: name })));

watch(structNames, (names) => {
  if (!names.includes(rootStruct.value)) {
    rootStruct.value = names[0] ?? '';
  }
});

const result = computed(() => {
  if (!hasInput.value) {
    return null;
  }
  try {
    if (isJsonToGo.value) {
      const converted = jsonToGo(input.value, rootName.value);
      return { ok: true as const, output: converted.code, meta: `${converted.structs} ${converted.structs === 1 ? 'struct' : 'structs'}` };
    }
    const formatted = goToJson(input.value, rootStruct.value);
    const lines = formatted.split('\n').length;
    return { ok: true as const, output: formatted, meta: `${lines} ${lines === 1 ? 'line' : 'lines'}` };
  }
  catch (err) {
    return { ok: false as const, message: err instanceof Error ? err.message : 'Could not convert this input.' };
  }
});

const output = computed(() => (result.value && result.value.ok ? result.value.output : ''));
const outputMeta = computed(() => (result.value && result.value.ok ? result.value.meta : ''));
const errorMessage = computed(() => (result.value && !result.value.ok ? result.value.message : ''));

function loadSample() {
  input.value = isJsonToGo.value ? sampleJson : sampleGo;
  notice.value = 'Sample loaded.';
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
  await copyToClipboard(output.value, 'Output');
}

function downloadOutput() {
  if (output.value === '') {
    return;
  }
  const filename = isJsonToGo.value ? 'types.go' : 'sample.json';
  downloadTextFile(filename, output.value);
  notice.value = `Downloaded ${filename}.`;
}

const jsonToGoLimits = [
  'Whole numbers become int and decimals become float64. JSON does not distinguish them, so this is a guess from the sample shape.',
  'Null values and empty arrays become any. One sample cannot prove the real type.',
  'Mixed-type arrays become []any. Go slices hold one type, so a union is impossible here.',
  'Always run gofmt before using the output.'
];

const goToJsonLimits = [
  'Only simple structs: fields, json tags, slices, maps, pointers, local nested structs, and embedded structs.',
  'Generics, interface methods, inline anonymous structs, and external types are rejected with a message, never guessed.',
  'Pick the root struct above. It defaults to the first struct in the file.',
  'Sample values are illustrations ("string", 42), not your real data.'
];

const faqItems = [
  {
    label: 'Is my code uploaded anywhere?',
    content: 'No. Conversion runs in this page with JavaScript in your browser. Closing the tab removes your input.'
  },
  {
    label: 'Why did my integer become int and my decimal float64?',
    content: 'JSON has a single number type, so the converter reads the shape: no fraction means int, a fraction means float64. Change the type yourself when your API expects otherwise.'
  },
  {
    label: 'What happens to json:"-" fields?',
    content: 'They are left out of the sample, exactly as Go encoding would omit them when marshaling.'
  },
  {
    label: 'Why was my struct rejected?',
    content: 'The parser handles simple struct declarations only. Generics, methods, and unusual types are refused with the exact reason instead of producing wrong JSON.'
  },
  {
    label: 'Are the sample values my data?',
    content: 'No. Go to JSON shows the shape with placeholder values so you can see field names and nesting. Paste real values yourself for documentation.'
  }
];
</script>

<template>
  <ToolPage
    title="Go Struct and JSON"
    intro="Turn a JSON sample into Go structs with tags, or a Go struct into a JSON sample. Everything runs in your browser."
    :notice="notice"
    :limits="isJsonToGo ? jsonToGoLimits : goToJsonLimits"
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
        label="Upload file"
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
        accept=".json,.go,.txt"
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
        <UFormField label="Direction">
          <USelect
            v-model="direction"
            :items="directionItems"
            class="w-full"
          />
        </UFormField>
        <UFormField
          v-if="isJsonToGo"
          label="Root struct name"
        >
          <UInput
            v-model="rootName"
            placeholder="Root"
            class="w-full font-mono"
          />
        </UFormField>
        <UFormField
          v-if="!isJsonToGo && structItems.length > 0"
          label="Root struct"
        >
          <USelect
            v-model="rootStruct"
            :items="structItems"
            class="w-full"
          />
        </UFormField>
      </div>
    </UCard>

    <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section :aria-label="isJsonToGo ? 'JSON input' : 'Go struct input'">
        <UFormField :label="isJsonToGo ? 'JSON input' : 'Go struct input'">
          <UTextarea
            id="go-input"
            v-model="input"
            :rows="14"
            :spellcheck="false"
            :placeholder="isJsonToGo ? 'Paste JSON here' : 'Paste Go structs here'"
            class="w-full font-mono"
          />
        </UFormField>
        <UAlert
          v-if="errorMessage"
          color="error"
          variant="soft"
          icon="ph:x-circle-bold"
          title="Cannot convert"
          :description="errorMessage"
          class="mt-2 font-mono"
        />
      </section>

      <section :aria-label="isJsonToGo ? 'Go struct output' : 'JSON sample output'">
        <div class="mb-1.5 flex h-6 items-center justify-between">
          <h2 class="text-sm font-medium text-toned">
            {{ isJsonToGo ? 'Go struct output' : 'JSON sample output' }}
          </h2>
          <p
            v-if="outputMeta !== ''"
            class="text-xs text-muted"
          >
            {{ outputMeta }}
          </p>
        </div>
        <div
          v-if="!hasInput"
          class="flex min-h-96 items-center justify-center rounded-xl border border-dashed border-muted p-6 text-center text-sm text-muted"
        >
          <p>{{ isJsonToGo ? 'Paste JSON on the left to generate Go structs here.' : 'Paste Go structs on the left to generate a JSON sample here.' }}</p>
        </div>
        <CodeBlock
          v-else-if="output"
          :code="output"
          :lang="isJsonToGo ? 'go' : 'json'"
        />
      </section>
    </div>

    <div class="mt-4 flex flex-wrap gap-2">
      <UButton
        color="primary"
        icon="ph:copy-simple-bold"
        label="Copy output"
        :disabled="output === ''"
        @click="copyOutput"
      />
      <UButton
        variant="outline"
        color="neutral"
        icon="ph:file-bold"
        :label="isJsonToGo ? 'Download .go file' : 'Download .json file'"
        :disabled="output === ''"
        @click="downloadOutput"
      />
    </div>
  </ToolPage>
</template>
