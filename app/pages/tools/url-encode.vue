<script setup lang="ts">
import { urlDecode, urlEncode } from '~/utils/tools/url-codec';
import { copyToClipboard, readFromClipboard } from '~/utils/clipboard';
import { downloadTextFile, readUploadedTextFile } from '~/utils/tools/download';

const samplePlain = 'https://example.com/search?q=halo dunia&lang=id €';
const sampleEncoded = 'https://example.com/search?q=halo%20dunia&lang=id%20%E2%82%AC';

const direction = ref<'encode' | 'decode'>('encode');
const scope = ref<'full' | 'component'>('full');
const input = ref('');
const fileInput = ref<HTMLInputElement | null>(null);

const directionItems = [
  { label: 'Encode text for URLs', value: 'encode' },
  { label: 'Decode percent-encoding', value: 'decode' }
];

const scopeItems = [
  { label: 'Full URL', value: 'full' },
  { label: 'Query component', value: 'component' }
];

const isEncode = computed(() => direction.value === 'encode');
const hasInput = computed(() => input.value.trim() !== '');

const result = computed(() => {
  if (!hasInput.value) {
    return null;
  }
  try {
    return {
      ok: true as const,
      output: isEncode.value ? urlEncode(input.value, scope.value) : urlDecode(input.value, scope.value)
    };
  }
  catch (err) {
    return { ok: false as const, message: err instanceof Error ? err.message : 'Could not convert this input.' };
  }
});

const output = computed(() => (result.value && result.value.ok ? result.value.output : ''));
const errorMessage = computed(() => (result.value && !result.value.ok ? result.value.message : ''));

function loadSample() {
  input.value = isEncode.value ? samplePlain : sampleEncoded;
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
  const filename = isEncode.value ? 'encoded.txt' : 'decoded.txt';
  downloadTextFile(filename, output.value);
}

const limits = [
  'Decoding rejects a bare percent sign or a truncated escape instead of guessing what was meant.',
  'Percent-decoding leaves plus untouched. A plus means space only in form-encoded bodies, which this tool does not assume.',
  'Full URL scope keeps structural characters such as colon, slash, question mark, and ampersand working. Query component scope encodes everything.'
];

const faqItems = [
  {
    label: 'Is my text uploaded anywhere?',
    content: 'No. Conversion runs in this page with JavaScript in your browser. Closing the tab removes your input.'
  },
  {
    label: 'Full URL or query component, which one?',
    content: 'Full URL keeps structural characters such as : / ? & working and encodes the rest. Query component encodes everything, so use it for a single value that itself contains & or =.'
  },
  {
    label: 'Why did decoding fail?',
    content: 'Every percent sign must be followed by exactly two hexadecimal digits. A bare % or a truncated sequence is rejected instead of guessed.'
  },
  {
    label: 'Why is my plus sign still a plus after decoding?',
    content: 'Percent-decoding leaves + alone. A plus means space only in form-encoded bodies, which this tool does not assume; replace + with %20 before encoding when you need a literal plus.'
  },
  {
    label: 'I encoded twice by accident, what now?',
    content: 'Run decode once to undo one layer. Doubled sequences like %2520 are a sign of double encoding, not broken input.'
  }
];
</script>

<template>
  <ToolPage
    title="URL Encode and Decode"
    intro="Percent-encode text for URLs and decode it back, for full addresses or single query values. Everything runs in your browser."
    :limits="limits"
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
        <UFormField label="Scope">
          <USelect
            v-model="scope"
            :items="scopeItems"
            class="w-full"
          />
        </UFormField>
      </div>
    </UCard>

    <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section :aria-label="isEncode ? 'Plain text input' : 'Encoded input'">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <label
            for="url-input"
            class="text-sm font-medium text-highlighted"
          >
            {{ isEncode ? 'Plain text input' : 'Encoded input' }}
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
              accept=".txt,text/plain"
              class="sr-only"
              tabindex="-1"
              aria-hidden="true"
              @change="onFileChosen"
            >
          </div>
        </div>
        <UTextarea
          id="url-input"
          v-model="input"
          :rows="12"
          :spellcheck="false"
          :placeholder="isEncode ? 'Type or paste text here' : 'Paste percent-encoded text here'"
          class="w-full font-mono"
          :ui="{ base: 'min-h-72 max-h-[28rem] font-mono text-sm leading-relaxed' }"
        />
        <UAlert
          v-if="errorMessage"
          color="error"
          variant="soft"
          icon="ph:x-circle-bold"
          title="Cannot decode"
          :description="errorMessage"
          class="mt-2 font-mono"
        />
      </section>

      <section :aria-label="isEncode ? 'Encoded output' : 'Decoded output'">
        <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <h2 class="text-sm font-medium text-highlighted">
              {{ isEncode ? 'Encoded output' : 'Decoded output' }}
            </h2>
            <span
              v-if="output !== ''"
              class="rounded-md bg-elevated px-2 py-0.5 font-mono text-xs text-muted"
            >
              {{ output.length }} {{ output.length === 1 ? 'char' : 'chars' }}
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
              label=".txt"
              class="min-h-8.5 px-2.5"
              :disabled="output === ''"
              @click="downloadOutput"
            />
          </div>
        </div>
        <div
          v-if="!hasInput"
          class="flex min-h-72 items-center justify-center rounded-xl border border-dashed border-accented bg-elevated/40 p-6 text-center text-sm text-muted"
        >
          <p>{{ isEncode ? 'Type text on the left to encode it here.' : 'Paste encoded text on the left to decode it here.' }}</p>
        </div>
        <pre
          v-else-if="output"
          class="max-h-[28rem] min-h-72 overflow-auto rounded-xl border border-accented bg-elevated p-4 font-mono text-sm leading-relaxed text-default wrap-break-word"
        ><code>{{ output }}</code></pre>
        <div
          v-else
          class="flex min-h-72 items-center justify-center rounded-xl border border-dashed border-accented bg-elevated/40 p-6 text-center text-sm text-muted"
        >
          <p>Fix the input error on the left to view the decoded output.</p>
        </div>
      </section>
    </div>
  </ToolPage>
</template>
