<script setup lang="ts">
import { base64Decode, base64Encode } from '~/utils/tools/base64';
import { copyToClipboard } from '~/utils/tools/clipboard';
import { downloadTextFile } from '~/utils/tools/download';

const sampleText = 'Hello, world! This is plain text with unicode: € ☃';
const sampleB64 = 'SGFsbywgZHVuaWEhIFRoaXMgaXMgcGxhaW4gdGV4dCB3aXRoIHVuaWNvZGU6IOKCrCDimIM=';

const direction = ref<'encode' | 'decode'>('encode');
const input = ref('');
const notice = ref('');
const fileInput = ref<HTMLInputElement | null>(null);

const directionItems = [
  { label: 'Encode text to Base64', value: 'encode' },
  { label: 'Decode Base64 to text', value: 'decode' }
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
      output: isEncode.value ? base64Encode(input.value) : base64Decode(input.value)
    };
  }
  catch (err) {
    return { ok: false as const, message: err instanceof Error ? err.message : 'Could not convert this input.' };
  }
});

const output = computed(() => (result.value && result.value.ok ? result.value.output : ''));
const errorMessage = computed(() => (result.value && !result.value.ok ? result.value.message : ''));

function loadSample() {
  input.value = isEncode.value ? sampleText : sampleB64;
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
  const filename = isEncode.value ? 'encoded.txt' : 'decoded.txt';
  downloadTextFile(filename, output.value);
  notice.value = `Downloaded ${filename}.`;
}

const limits = [
  'Base64 output is about 37% larger than the input. That overhead is part of the format, not a bug.',
  'Decoding accepts only the standard alphabet (A-Z, a-z, 0-9, plus, slash) with up to two padding characters. URL-safe variants must be converted first.',
  'Whitespace is ignored, but any other stray character is rejected with an error instead of being decoded silently.'
];

const faqItems = [
  {
    label: 'Is my text uploaded anywhere?',
    content: 'No. Conversion runs in this page with JavaScript in your browser. Closing the tab removes your input.'
  },
  {
    label: 'Does encoding handle non-English text?',
    content: 'Yes. Input is encoded as UTF-8 first, so accented characters and emoji round-trip correctly, unlike naive encoders that only handle Latin letters.'
  },
  {
    label: 'Why did decoding fail?',
    content: 'Standard Base64 only allows A-Z, a-z, 0-9, plus, slash, and up to two padding characters, in a length divisible by four. Whitespace is ignored; anything else is rejected with an error instead of silent garbage.'
  },
  {
    label: 'What about URL-safe Base64?',
    content: 'This tool reads standard Base64. URL-safe variants replace plus with dash and slash with underscore; convert those two characters back before pasting here.'
  },
  {
    label: 'Is Base64 encryption?',
    content: 'No. It is an encoding anyone can reverse, useful for transport, not for secrecy. Never paste secrets expecting protection.'
  }
];
</script>

<template>
  <ToolPage
    title="Base64 Encode and Decode"
    intro="Convert text to Base64 and back. Encoding is UTF-8 safe, decoding rejects malformed input, and everything runs in your browser."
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
        label="Upload .txt"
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
        accept=".txt,text/plain"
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
      </div>
    </UCard>

    <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section :aria-label="isEncode ? 'Plain text input' : 'Base64 input'">
        <UFormField :label="isEncode ? 'Plain text input' : 'Base64 input'">
          <UTextarea
            id="b64-input"
            v-model="input"
            :rows="12"
            :spellcheck="false"
            :placeholder="isEncode ? 'Type or paste text here' : 'Paste Base64 here'"
            class="w-full font-mono"
          />
        </UFormField>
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

      <section :aria-label="isEncode ? 'Base64 output' : 'Decoded text output'">
        <div class="mb-1.5 flex h-6 items-center justify-between">
          <h2 class="text-sm font-medium text-toned">
            {{ isEncode ? 'Base64 output' : 'Decoded text' }}
          </h2>
          <p
            v-if="output !== ''"
            class="text-xs text-muted"
          >
            {{ output.length }} {{ output.length === 1 ? 'character' : 'characters' }}
          </p>
        </div>
        <div
          v-if="!hasInput"
          class="flex min-h-72 items-center justify-center rounded-xl border border-dashed border-muted p-6 text-center text-sm text-muted"
        >
          <p>{{ isEncode ? 'Type text on the left to encode it here.' : 'Paste Base64 on the left to decode it here.' }}</p>
        </div>
        <pre
          v-else-if="output"
          class="max-h-[28rem] min-h-72 overflow-auto rounded-xl border border-muted bg-elevated p-4 font-mono text-sm leading-relaxed text-default wrap-break-word"
        ><code>{{ output }}</code></pre>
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
        label="Download .txt file"
        :disabled="output === ''"
        @click="downloadOutput"
      />
    </div>
  </ToolPage>
</template>
