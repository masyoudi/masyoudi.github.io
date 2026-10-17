<script setup lang="ts">
import { jsonToRust, listRustStructs, rustToJson } from '~/utils/tools/rust-serde';
import { copyToClipboard, readFromClipboard } from '~/utils/clipboard';
import { downloadTextFile, readUploadedTextFile } from '~/utils/tools/download';

const sampleJson = '{"id":42,"price":9.5,"userName":"Ada","active":true,"tags":["serde"],"address":{"city":"London"}}';

const sampleRust = [
  '#[derive(Debug, Serialize, Deserialize)]',
  'pub struct Address {',
  '    pub city: String,',
  '    pub zip: Option<String>,',
  '}',
  '',
  '#[derive(Debug, Serialize, Deserialize)]',
  'pub enum Status {',
  '    Active,',
  '    Retired,',
  '}',
  '',
  '#[derive(Debug, Serialize, Deserialize)]',
  'pub struct User {',
  '    pub id: i64,',
  '    #[serde(rename = "fullName")]',
  '    pub full_name: String, // comment',
  '    #[serde(skip)]',
  '    pub secret: String,',
  '    pub tags: Vec<String>,',
  '    pub home: Option<Address>,',
  '    pub status: Status,',
  '}'
].join('\n');

const direction = ref<'jsonToRust' | 'rustToJson'>('jsonToRust');
const rootName = ref('Root');
const rootStruct = ref('');
const input = ref('');
const fileInput = ref<HTMLInputElement | null>(null);

const directionItems = [
  { label: 'JSON to Rust struct', value: 'jsonToRust' },
  { label: 'Rust struct to JSON', value: 'rustToJson' }
];

const isJsonToRust = computed(() => direction.value === 'jsonToRust');
const hasInput = computed(() => input.value.trim() !== '');

const structNames = computed(() => {
  if (isJsonToRust.value || !hasInput.value) {
    return [] as string[];
  }
  try {
    return listRustStructs(input.value);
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
    if (isJsonToRust.value) {
      const converted = jsonToRust(input.value, rootName.value);
      return { ok: true as const, output: converted.code, meta: `${converted.structs} ${converted.structs === 1 ? 'struct' : 'structs'}` };
    }
    const formatted = rustToJson(input.value, rootStruct.value);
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
  input.value = isJsonToRust.value ? sampleJson : sampleRust;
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
  const filename = isJsonToRust.value ? 'types.rs' : 'sample.json';
  downloadTextFile(filename, output.value);
}

const jsonToRustLimits = [
  'Whole numbers become i64 and decimals become f64. JSON does not distinguish them, so this is a guess from the sample shape.',
  'Null values and empty arrays become serde_json::Value. One sample cannot prove the real type.',
  'Mixed-type arrays become Vec<serde_json::Value>. A vector holds one type, so a union is impossible here.',
  'Always run cargo check before using the output.'
];

const rustToJsonLimits = [
  'Only braced structs with named fields, plus unit-only enums. Lifetimes, generics, tuple structs, and data-carrying enum variants are rejected with a message, never guessed.',
  'Supported serde attributes: rename, skip, default, flatten. Other attributes are ignored.',
  'Pick the root struct above. It defaults to the first struct in the file.',
  'Sample values are illustrations ("string", 42), not your real data.'
];

const faqItems = [
  {
    label: 'Is my code uploaded anywhere?',
    content: 'No. Conversion runs in this page with JavaScript in your browser. Closing the tab removes your input.'
  },
  {
    label: 'Why did my field get a rename attribute?',
    content: 'Rust fields are snake_case by convention. When your JSON key differs from that convention, the converter adds rename so serialization still round-trips exactly.'
  },
  {
    label: 'What happens to skipped fields?',
    content: 'Fields marked skip are left out of the sample, matching what serde would omit when serializing.'
  },
  {
    label: 'Why was my enum rejected?',
    content: 'Only unit variants map cleanly to a JSON string. Enums carrying data serialize as nested structures the sample cannot invent, so they are refused with the exact reason.'
  },
  {
    label: 'Are the sample values my data?',
    content: 'No. Struct to JSON shows the shape with placeholder values so you can see field names and nesting. Paste real values yourself for documentation.'
  }
];
</script>

<template>
  <ToolPage
    title="Rust Serde Struct and JSON"
    intro="Turn a JSON sample into serde structs, or a serde struct into a JSON sample. Everything runs in your browser."
    :limits="isJsonToRust ? jsonToRustLimits : rustToJsonLimits"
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
          v-if="isJsonToRust"
          label="Root struct name"
        >
          <UInput
            v-model="rootName"
            placeholder="Root"
            class="w-full font-mono"
          />
        </UFormField>
        <UFormField
          v-if="!isJsonToRust && structItems.length > 0"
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
      <section :aria-label="isJsonToRust ? 'JSON input' : 'Rust struct input'">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label
            for="rust-input"
            class="text-sm font-medium text-highlighted"
          >
            {{ isJsonToRust ? 'JSON input' : 'Rust struct input' }}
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
              @click="clearAll"
            />
            <input
              ref="fileInput"
              type="file"
              accept=".json,.rs,.txt"
              class="sr-only"
              tabindex="-1"
              aria-hidden="true"
              @change="onFileChosen"
            >
          </div>
        </div>
        <UTextarea
          id="rust-input"
          v-model="input"
          :rows="16"
          :spellcheck="false"
          :placeholder="isJsonToRust ? 'Paste JSON here' : 'Paste Rust structs here'"
          :ui="{ base: 'min-h-96 max-h-[32rem] font-mono text-sm leading-relaxed' }"
          class="w-full font-mono"
        />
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

      <section :aria-label="isJsonToRust ? 'Rust struct output' : 'JSON sample output'">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-baseline gap-2.5">
            <h2 class="text-sm font-medium text-highlighted">
              {{ isJsonToRust ? 'Rust struct output' : 'JSON sample output' }}
            </h2>
            <p
              v-if="outputMeta !== ''"
              class="font-mono text-xs text-muted"
            >
              {{ outputMeta }}
            </p>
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
              icon="ph:file-bold"
              :label="isJsonToRust ? 'Download .rs' : 'Download .json'"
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
          <p>{{ isJsonToRust ? 'Paste JSON on the left to generate Rust structs here.' : 'Paste Rust structs on the left to generate a JSON sample here.' }}</p>
        </div>
        <div
          v-else-if="errorMessage"
          class="flex min-h-96 items-center justify-center rounded-xl border border-dashed border-accented bg-elevated/40 p-6 text-center text-sm text-muted"
        >
          <p>Fix the input error on the left to generate output.</p>
        </div>
        <CodeBlock
          v-else-if="output"
          :code="output"
          :lang="isJsonToRust ? 'rust' : 'json'"
        />
      </section>
    </div>
  </ToolPage>
</template>
