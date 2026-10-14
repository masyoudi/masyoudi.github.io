<script setup lang="ts">
import {
  RESIZE_MAX,
  RESIZE_MIN,
  loadImageFile,
  outputFilename,
  renderExact,
  resolveResize,
  revokeImage
} from '~/utils/tools/image-compress';
import type { CompressFormat, CompressResult, LoadedImage } from '~/utils/tools/image-compress';
import { downloadBlobFile } from '~/utils/tools/download';

const image = ref<LoadedImage | null>(null);
const result = ref<CompressResult | null>(null);
const targetWidth = ref(0);
const targetHeight = ref(0);
const lockAspect = ref(true);
const format = ref<CompressFormat>('jpeg');
const quality = ref(80);
const isBusy = ref(false);
const errorMessage = ref('');
const notice = ref('');

const formatItems = [
  { label: 'JPEG', value: 'jpeg' },
  { label: 'PNG', value: 'png' },
  { label: 'WebP', value: 'webp' }
];

function syncFromWidth(value: number | null) {
  if (!image.value || value === null) {
    return;
  }
  try {
    const resolved = resolveResize(image.value.width, image.value.height, value, lockAspect.value ? null : targetHeight.value, lockAspect.value);
    targetWidth.value = resolved.width;
    targetHeight.value = resolved.height;
  }
  catch (err) {
    errorMessage.value = err instanceof Error ? err.message : 'Invalid dimensions.';
  }
}

function syncFromHeight(value: number | null) {
  if (!image.value || value === null) {
    return;
  }
  try {
    const resolved = resolveResize(image.value.width, image.value.height, lockAspect.value ? null : targetWidth.value, value, lockAspect.value);
    targetWidth.value = resolved.width;
    targetHeight.value = resolved.height;
  }
  catch (err) {
    errorMessage.value = err instanceof Error ? err.message : 'Invalid dimensions.';
  }
}

function onToggleLock(locked: boolean) {
  lockAspect.value = locked;
  if (locked) {
    syncFromWidth(targetWidth.value);
  }
}

const FORMAT_BY_MIME: Record<string, CompressFormat> = {
  'image/jpeg': 'jpeg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'png'
};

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
    format.value = FORMAT_BY_MIME[file.type] ?? 'jpeg';
    targetWidth.value = image.value.width;
    targetHeight.value = image.value.height;
    notice.value = `Loaded ${file.name}. Type dimensions below. The preview follows automatically.`;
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

const rendering = ref(false);
const renderedKey = ref('');
let renderTimer: ReturnType<typeof setTimeout> | null = null;
let renderSeq = 0;

function renderKey(): string {
  return `${targetWidth.value}x${targetHeight.value}-${format.value}-${quality.value}`;
}

const isDirty = computed(() => renderedKey.value !== renderKey() || !result.value);

async function refreshPreview() {
  if (!image.value) {
    return;
  }
  const seq = ++renderSeq;
  rendering.value = true;
  errorMessage.value = '';
  try {
    const dims = resolveResize(image.value.width, image.value.height, targetWidth.value, targetHeight.value, false);
    const out = await renderExact(image.value, dims.width, dims.height, format.value, quality.value / 100);
    if (seq !== renderSeq) {
      revokeImage(out);
      return;
    }
    revokeImage(result.value);
    result.value = out;
    renderedKey.value = renderKey();
  }
  catch (err) {
    if (seq !== renderSeq) {
      return;
    }
    errorMessage.value = err instanceof Error ? err.message : 'Render failed.';
  }
  finally {
    if (seq === renderSeq) {
      rendering.value = false;
    }
  }
}

function scheduleRender() {
  if (!image.value) {
    return;
  }
  if (renderTimer) {
    clearTimeout(renderTimer);
  }
  renderTimer = setTimeout(() => {
    void refreshPreview();
  }, 300);
}

async function downloadResult() {
  if (!image.value) {
    return;
  }
  if (isDirty.value) {
    await refreshPreview();
  }
  if (!result.value || !image.value) {
    return;
  }
  const filename = outputFilename(image.value.name, format.value, '-resized');
  downloadBlobFile(filename, result.value.blob);
  notice.value = `Downloaded ${filename}.`;
}

function removeImage() {
  if (renderTimer) {
    clearTimeout(renderTimer);
    renderTimer = null;
  }
  renderSeq += 1;
  revokeImage(image.value);
  revokeImage(result.value);
  image.value = null;
  result.value = null;
  renderedKey.value = '';
  errorMessage.value = '';
  notice.value = 'Image removed.';
}

watch([targetWidth, targetHeight, format, quality], () => {
  scheduleRender();
});

onUnmounted(() => {
  if (renderTimer) {
    clearTimeout(renderTimer);
  }
  renderSeq += 1;
  revokeImage(image.value);
  revokeImage(result.value);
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

const limits = [
  'Type exact dimensions; the preview re-renders automatically after a short pause.',
  'Enlarging softens the image. Upscaling invents no detail, it only spreads pixels.',
  'Dimensions are capped between 16 and 8000 px so the browser tab survives.',
  'PNG ignores the quality slider because it is lossless. GIF input keeps the first frame only.'
];

const faqItems = [
  {
    label: 'Is my image uploaded anywhere?',
    content: 'No. Resizing runs in this page with browser APIs. Closing the tab removes your image.'
  },
  {
    label: 'What does lock aspect do?',
    content: 'It keeps the original proportions. With the lock on, width leads: type a width and the height follows.'
  },
  {
    label: 'Why is my result blurry?',
    content: 'Enlarging always softens. For crisp output, resize down from a larger source instead of up from a small one.'
  }
];
</script>

<template>
  <ToolPage
    title="Image Resize"
    intro="Type exact dimensions and the preview follows automatically. Everything runs in your browser."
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
      description="JPEG, PNG, WebP, or GIF."
      @select="onUploadSelect"
    />

    <div v-else>
      <UAlert
        v-if="errorMessage"
        color="error"
        variant="soft"
        icon="ph:x-circle-bold"
        title="Cannot resize"
        :description="errorMessage"
        class="mt-2 font-mono"
      />

      <figure class="mt-6">
        <img
          :src="image.url"
          :alt="`Source image ${image.name}`"
          class="max-h-80 w-full rounded-xl border border-muted object-contain bg-elevated"
        >
        <figcaption class="mt-2 text-center font-mono text-xs text-muted">
          Target {{ targetWidth }} by {{ targetHeight }} px. Original {{ image.width }} by {{ image.height }} px.
        </figcaption>
      </figure>

      <UCard
        variant="outline"
        class="mt-6"
      >
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <UFormField label="Width (px)">
            <UInput
              :model-value="targetWidth"
              type="number"
              :min="RESIZE_MIN"
              :max="RESIZE_MAX"
              class="w-full font-mono"
              @update:model-value="syncFromWidth(typeof $event === 'string' && $event === '' ? null : Number($event))"
            />
          </UFormField>
          <UFormField label="Height (px)">
            <UInput
              :model-value="targetHeight"
              type="number"
              :min="RESIZE_MIN"
              :max="RESIZE_MAX"
              class="w-full font-mono"
              @update:model-value="syncFromHeight(typeof $event === 'string' && $event === '' ? null : Number($event))"
            />
          </UFormField>
          <UFormField label="Output format">
            <USelect
              v-model="format"
              :items="formatItems"
              class="w-full"
            />
          </UFormField>
          <UFormField :label="`Quality: ${quality}%${format === 'png' ? ' (ignored for PNG)' : ''}`">
            <input
              v-model.number="quality"
              type="range"
              min="1"
              max="100"
              :disabled="format === 'png'"
              aria-label="Output quality percent"
              class="h-10 w-full accent-primary disabled:opacity-40"
            >
          </UFormField>
        </div>
        <div class="mt-4 flex flex-wrap items-center gap-2">
          <UCheckbox
            :model-value="lockAspect"
            label="Lock aspect ratio"
            @update:model-value="onToggleLock($event as boolean)"
          />
        </div>
        <div class="mt-4 flex flex-wrap gap-2">
          <UButton
            variant="outline"
            color="neutral"
            icon="ph:x-bold"
            label="Remove image"
            @click="removeImage"
          />
        </div>
      </UCard>

      <div
        v-if="result"
        class="mt-6"
      >
        <div class="mb-1.5 flex h-6 items-center justify-between">
          <h2 class="text-sm font-medium text-toned">
            Result ({{ result.width }} by {{ result.height }} px, {{ formatSize(result.size) }})
          </h2>
          <p
            v-if="rendering || isDirty"
            class="text-xs text-muted"
          >
            Updating preview...
          </p>
        </div>
        <img
          :src="result.url"
          alt="Resized result preview"
          class="max-h-96 w-full rounded-xl border border-muted object-contain bg-elevated"
        >
        <div class="mt-3">
          <UButton
            color="primary"
            icon="ph:file-bold"
            label="Download result"
            :loading="rendering"
            @click="downloadResult"
          />
        </div>
      </div>
      <div
        v-else-if="rendering || isBusy"
        class="mt-6"
        aria-label="Rendering result"
      >
        <USkeleton class="h-48 w-full" />
      </div>
    </div>
  </ToolPage>
</template>
