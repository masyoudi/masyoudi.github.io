<script setup lang="ts">
import { urlDecode, urlEncode } from '~/utils/tools/url-codec';
import { copyToClipboard } from '~/utils/tools/clipboard';
import { downloadTextFile } from '~/utils/tools/download';

const samplePlain = 'https://example.com/search?q=halo dunia&lang=id €';
const sampleEncoded = 'https://example.com/search?q=halo%20dunia&lang=id%20%E2%82%AC';

const direction = ref<'encode' | 'decode'>('encode');
const scope = ref<'full' | 'component'>('full');
const input = ref('');
const notice = ref('');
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
        <UFormField :label="isEncode ? 'Plain text input' : 'Encoded input'">
          <UTextarea
            id="url-input"
            v-model="input"
            :rows="12"
            :spellcheck="false"
            :placeholder="isEncode ? 'Type or paste text here' : 'Paste percent-encoded text here'"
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

      <section :aria-label="isEncode ? 'Encoded output' : 'Decoded output'">
        <div class="mb-1.5 flex h-6 items-center justify-between">
          <h2 class="text-sm font-medium text-toned">
            {{ isEncode ? 'Encoded output' : 'Decoded output' }}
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
          <p>{{ isEncode ? 'Type text on the left to encode it here.' : 'Paste encoded text on the left to decode it here.' }}</p>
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
