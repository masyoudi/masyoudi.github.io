<script setup lang="ts">
import {
  compressImage,
  loadImageFile,
  outputFilename,
  revokeImage
} from '~/utils/tools/image-compress';
import type { CompressFormat, CompressResult, LoadedImage } from '~/utils/tools/image-compress';
import { downloadBlobFile } from '~/utils/tools/download';

const image = ref<LoadedImage | null>(null);
const result = ref<CompressResult | null>(null);
const isBusy = ref(false);
const errorMessage = ref('');
const notice = ref('');

const format = ref<CompressFormat>('jpeg');
const quality = ref(80);
const maxWidth = ref<number | null>(1920);

const isPng = computed(() => format.value === 'png');

const formatItems = [
  { label: 'JPEG', value: 'jpeg' },
  { label: 'PNG', value: 'png' },
  { label: 'WebP', value: 'webp' }
];

const widthItems = [
  { label: 'Original size', value: null },
  { label: 'Up to 800 px', value: 800 },
  { label: 'Up to 1280 px', value: 1280 },
  { label: 'Up to 1920 px', value: 1920 }
];

const savings = computed(() => {
  if (!image.value || !result.value) {
    return null;
  }
  const pct = Math.round((1 - result.value.size / image.value.size) * 100);
  return pct >= 0 ? `saved ${pct}%` : `grew ${Math.abs(pct)}%`;
});

function formatSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

function clearResult(message: string) {
  revokeImage(result.value);
  result.value = null;
  if (message !== '') {
    notice.value = message;
  }
}

async function takeFile(file: File | undefined) {
  if (!file) {
    return;
  }
  isBusy.value = true;
  errorMessage.value = '';
  try {
    revokeImage(image.value);
    revokeImage(result.value);
    result.value = null;
    image.value = await loadImageFile(file);
    notice.value = `Loaded ${file.name}. Choose settings and compress.`;
  }
  catch (err) {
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

async function compress() {
  if (!image.value) {
    return;
  }
  isBusy.value = true;
  errorMessage.value = '';
  try {
    revokeImage(result.value);
    result.value = await compressImage(image.value, {
      format: format.value,
      quality: quality.value / 100,
      maxWidth: maxWidth.value
    });
    notice.value = 'Compressed. Download the result below.';
  }
  catch (err) {
    errorMessage.value = err instanceof Error ? err.message : 'Compression failed.';
  }
  finally {
    isBusy.value = false;
  }
}

function downloadResult() {
  if (!image.value || !result.value) {
    return;
  }
  const filename = outputFilename(image.value.name, format.value);
  downloadBlobFile(filename, result.value.blob);
  notice.value = `Downloaded ${filename}.`;
}

function removeImage() {
  revokeImage(image.value);
  revokeImage(result.value);
  image.value = null;
  result.value = null;
  errorMessage.value = '';
  notice.value = 'Image removed.';
}

watch([format, quality, maxWidth], () => {
  if (result.value) {
    clearResult('Settings changed. Compress again for a fresh result.');
  }
});

onUnmounted(() => {
  revokeImage(image.value);
  revokeImage(result.value);
});

const limits = [
  'PNG is lossless, so the quality slider does nothing for PNG output. Shrink dimensions to make PNG files smaller.',
  'GIF input keeps the first frame only. Animation is not preserved.',
  'Phone photo orientation is normalized automatically from EXIF data.',
  'Very large images can be slow and memory-hungry. Past about 20 megapixels, resize first in a desktop editor.',
  'AVIF output depends on the browser. If encoding fails here, use JPEG or PNG instead.'
];

const faqItems = [
  {
    label: 'Is my photo uploaded anywhere?',
    content: 'No. Decoding and encoding run in this page with browser APIs. Closing the tab removes your image.'
  },
  {
    label: 'Why did my PNG get bigger?',
    content: 'Re-encoding can add overhead, especially from JPEG sources with noise. The result shows honest before and after sizes, including when the file grew.'
  },
  {
    label: 'Which format should I pick?',
    content: 'JPEG for photos, WebP for the smallest files where supported, PNG when you need transparency or pixel-exact edges like screenshots and logos.'
  },
  {
    label: 'What does max width do?',
    content: 'Images wider than the limit are scaled down proportionally. Smaller images are never enlarged, since upscaling invents no detail.'
  },
  {
    label: 'Why is there no copy button?',
    content: 'The result is binary data, not text, so there is nothing meaningful to put on the clipboard. Download is the only honest action.'
  }
];
</script>

<template>
  <ToolPage
    title="Image Compression"
    intro="Shrink photos and screenshots by lowering quality or dimensions. Everything runs in your browser; nothing is uploaded."
    :notice="notice"
    :limits="limits"
    :faq="faqItems"
  >
    <ToolUpload
      v-if="!image"
      accept="image/jpeg,image/png,image/webp,image/gif"
      :busy="isBusy"
      busy-label="Reading image..."
      label="Drop an image here or click to choose"
      description="JPEG, PNG, WebP, or GIF. One file at a time."
      @select="onUploadSelect"
    />

    <div v-else>
      <UAlert
        v-if="errorMessage"
        color="error"
        variant="soft"
        icon="ph:x-circle-bold"
        title="Cannot process image"
        :description="errorMessage"
        class="mt-2 font-mono"
      />

      <UCard
        variant="outline"
        class="mt-6"
      >
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <UFormField label="Output format">
            <USelect
              v-model="format"
              :items="formatItems"
              class="w-full"
            />
          </UFormField>
          <UFormField label="Max width">
            <USelect
              v-model="maxWidth"
              :items="widthItems"
              class="w-full"
            />
          </UFormField>
          <UFormField :label="`Quality: ${quality}%${isPng ? ' (ignored for PNG)' : ''}`">
            <input
              v-model.number="quality"
              type="range"
              min="1"
              max="100"
              :disabled="isPng"
              aria-label="Output quality percent"
              class="h-10 w-full accent-primary disabled:opacity-40"
            >
          </UFormField>
        </div>
        <div class="mt-4 flex flex-wrap gap-2">
          <UButton
            color="primary"
            icon="ph:file-bold"
            label="Compress image"
            :loading="isBusy"
            @click="compress"
          />
          <UButton
            variant="outline"
            color="neutral"
            icon="ph:x-bold"
            label="Remove image"
            @click="removeImage"
          />
        </div>
      </UCard>

      <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section aria-label="Original image">
          <h2 class="mb-1.5 text-sm font-medium text-toned">
            Original ({{ formatSize(image.size) }}, {{ image.width }} by {{ image.height }} px)
          </h2>
          <img
            :src="image.url"
            :alt="`Original image ${image.name}`"
            class="max-h-96 w-full rounded-xl border border-muted object-contain bg-elevated"
          >
        </section>
        <section aria-label="Compressed result">
          <div class="mb-1.5 flex h-6 items-center justify-between">
            <h2 class="text-sm font-medium text-toned">
              Compressed
            </h2>
            <p
              v-if="result && savings"
              class="text-xs text-muted"
            >
              {{ formatSize(result.size) }}, {{ savings }}
            </p>
          </div>
          <div
            v-if="isBusy && !result"
            class="min-h-48"
            aria-label="Compressing image"
          >
            <USkeleton class="h-48 w-full" />
          </div>
          <img
            v-else-if="result"
            :src="result.url"
            alt="Compressed result preview"
            class="max-h-96 w-full rounded-xl border border-muted object-contain bg-elevated"
          >
          <div
            v-else
            class="flex min-h-48 items-center justify-center rounded-xl border border-dashed border-muted p-6 text-center text-sm text-muted"
          >
            <p>Press Compress image to see the result here.</p>
          </div>
          <div
            v-if="result"
            class="mt-3"
          >
            <UButton
              color="primary"
              icon="ph:file-bold"
              label="Download result"
              @click="downloadResult"
            />
          </div>
        </section>
      </div>
    </div>
  </ToolPage>
</template>
