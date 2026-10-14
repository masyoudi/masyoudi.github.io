<script setup lang="ts">
import { formatSize, imageToDataUri } from '~/utils/tools/image-to-base64';
import { copyToClipboard } from '~/utils/tools/clipboard';
import type { ImageDataUri } from '~/utils/tools/image-to-base64';
import { downloadTextFile } from '~/utils/tools/download';

const data = ref<ImageDataUri | null>(null);
const fileName = ref('');
const previewUrl = ref<string | null>(null);
const isBusy = ref(false);
const errorMessage = ref('');
const notice = ref('');

async function takeFile(file: File | undefined) {
  if (!file) {
    return;
  }
  isBusy.value = true;
  errorMessage.value = '';
  try {
    if (previewUrl.value) {
      URL.revokeObjectURL(previewUrl.value);
      previewUrl.value = null;
    }
    data.value = await imageToDataUri(file);
    fileName.value = file.name;
    previewUrl.value = URL.createObjectURL(file);
    notice.value = 'Converted. Copy the data URI or download it as text.';
  }
  catch (err) {
    data.value = null;
    errorMessage.value = err instanceof Error ? err.message : 'Could not read this image.';
  }
  finally {
    isBusy.value = false;
  }
}

function onUploadSelect(file: File, multiple: boolean) {
  if (multiple) {
    notice.value = 'Multiple files dropped. Using the first one.';
  }
  void takeFile(file);
}

async function copyUri() {
  if (!data.value) {
    return;
  }
  await copyToClipboard(data.value.uri, 'Data URI');
}

function downloadUri() {
  if (!data.value) {
    return;
  }
  const base = fileName.value.replace(/\.[^.]+$/, '') || 'image';
  const filename = `${base}-data-uri.txt`;
  downloadTextFile(filename, data.value.uri);
  notice.value = `Downloaded ${filename}.`;
}

function removeImage() {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = null;
  }
  data.value = null;
  fileName.value = '';
  errorMessage.value = '';
  notice.value = 'Image removed.';
}

onUnmounted(() => {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
  }
});

const limits = [
  'Data URIs are about 37% larger than the file. Only embed small assets like icons; link larger images normally.',
  'Very large images produce giant strings that can freeze this tab. Stay under a few megabytes of source.',
  'GIF input uses the first frame only. SVG keeps its markup inside the URI.'
];

const faqItems = [
  {
    label: 'Is my image uploaded anywhere?',
    content: 'No. Reading and encoding run in this page with browser APIs. Closing the tab removes your image.'
  },
  {
    label: 'Why is the output bigger than my file?',
    content: 'Base64 uses four characters for every three bytes, plus the data: prefix. That overhead is inherent to the format, not a tool bug.'
  },
  {
    label: 'How do I use this in CSS or HTML?',
    content: 'Paste the URI as a url() value in CSS or an img src in HTML. Keep it for small icons; large photos belong in separate files.'
  },
  {
    label: 'My file type was rejected, why?',
    content: 'Only JPEG, PNG, WebP, GIF, and SVG are accepted. Formats like HEIC or AVIF decode inconsistently across browsers, so they are refused with a message instead of half-working.'
  },
  {
    label: 'Can I convert back from a data URI?',
    content: 'Yes, in reverse: decode the Base64 part with the Base64 tool. This page only encodes images to URIs.'
  }
];
</script>

<template>
  <ToolPage
    title="Image to Base64"
    intro="Turn an image into a data URI for embedding in CSS or HTML. Everything runs in your browser."
    :notice="notice"
    :limits="limits"
    :faq="faqItems"
  >
    <ToolUpload
      v-if="!data && !isBusy"
      accept="image/jpeg,image/png,image/webp,image/gif,image/svg+xml"
      label="Drop an image here or click to choose"
      description="JPEG, PNG, WebP, GIF, or SVG. Small icons work best."
      @select="onUploadSelect"
    />

    <div v-else>
      <UAlert
        v-if="errorMessage"
        color="error"
        variant="soft"
        icon="ph:x-circle-bold"
        title="Cannot read image"
        :description="errorMessage"
        class="mt-2 font-mono"
      />

      <div
        v-if="isBusy"
        aria-label="Converting image"
      >
        <USkeleton class="h-32 w-full" />
      </div>

      <div
        v-if="data"
        class="mt-6"
      >
        <div class="flex flex-wrap items-center gap-4 rounded-xl border border-muted bg-elevated p-4">
          <img
            v-if="previewUrl"
            :src="previewUrl"
            :alt="`Preview of ${fileName}`"
            class="h-16 w-16 rounded-lg object-contain"
          >
          <div class="text-sm">
            <p class="font-medium text-highlighted">
              {{ fileName }}
            </p>
            <p class="mt-0.5 font-mono text-xs text-muted">
              {{ data.mime }}, {{ formatSize(data.bytes) }} file, {{ formatSize(data.uri.length) }} as URI (+{{ data.inflatedPercent }}%)
            </p>
          </div>
        </div>

        <h2 class="mb-1.5 mt-6 text-sm font-medium text-toned">
          Data URI
        </h2>
        <pre
          class="max-h-72 min-h-36 overflow-auto rounded-xl border border-muted bg-elevated p-4 font-mono text-sm leading-relaxed text-default wrap-break-word whitespace-pre-wrap"
        ><code>{{ data.uri }}</code></pre>

        <div class="mt-4 flex flex-wrap gap-2">
          <UButton
            color="primary"
            icon="ph:copy-simple-bold"
            label="Copy data URI"
            @click="copyUri"
          />
          <UButton
            variant="outline"
            color="neutral"
            icon="ph:file-bold"
            label="Download .txt file"
            @click="downloadUri"
          />
          <UButton
            variant="outline"
            color="neutral"
            icon="ph:x-bold"
            label="Remove image"
            @click="removeImage"
          />
        </div>
      </div>
    </div>
  </ToolPage>
</template>
