<script setup lang="ts">
import { APPLE_TOUCH_SIZE, ICO_SIZES, generateFavicon, loadSourceImage, revokeFavicon } from '~/utils/tools/favicon';
import { copyToClipboard } from '~/utils/clipboard';
import type { FaviconSet, FaviconSource } from '~/utils/tools/favicon';
import { revokeImage } from '~/utils/tools/image-compress';
import { downloadBlobFile } from '~/utils/tools/download';

const image = ref<FaviconSource | null>(null);
const favicon = ref<FaviconSet | null>(null);
const isBusy = ref(false);
const errorMessage = ref('');

async function takeFile(file: File | undefined) {
  if (!file) {
    return;
  }
  isBusy.value = true;
  errorMessage.value = '';
  try {
    revokeImage(image.value);
    image.value = null;
    revokeFavicon(favicon.value);
    favicon.value = null;
    image.value = await loadSourceImage(file);
    favicon.value = await generateFavicon(image.value);
  }
  catch (err) {
    revokeImage(image.value);
    image.value = null;
    revokeFavicon(favicon.value);
    favicon.value = null;
    errorMessage.value = err instanceof Error ? err.message : 'Could not process this image.';
  }
  finally {
    isBusy.value = false;
  }
}

function onUploadSelect(file: File) {
  void takeFile(file);
}

function removeImage() {
  revokeImage(image.value);
  revokeFavicon(favicon.value);
  image.value = null;
  favicon.value = null;
  errorMessage.value = '';
}

function downloadIco() {
  if (!favicon.value) {
    return;
  }
  downloadBlobFile('favicon.ico', favicon.value.ico);
}

function downloadAppleTouch() {
  const png = favicon.value?.pngs[0];
  if (!png) {
    return;
  }
  downloadBlobFile('apple-touch-icon.png', png.blob);
}

function downloadSvg() {
  if (!favicon.value?.svg) {
    return;
  }
  downloadBlobFile('favicon.svg', favicon.value.svg.blob);
}

async function copyHtml() {
  if (!favicon.value) {
    return;
  }
  await copyToClipboard(favicon.value.html, 'HTML snippet');
}

onUnmounted(() => {
  revokeImage(image.value);
  revokeFavicon(favicon.value);
});

const limits = [
  'Non-square images are center-cropped to a square for ICO and Apple touch icon outputs. Important edges near the border may be cut; crop first for full control.',
  'The ICO file holds 16, 32, and 48 px PNG-compressed images. Very old browsers that need BMP-encoded icons are not covered.',
  'SVG input is rasterized in the browser for ICO and Apple touch icon, and also exported as a sanitized favicon.svg. SVGs that rely on external fonts or remote images cannot be rasterized.',
  'GIF input keeps the first frame only. Transparency is preserved where the format supports it.',
  'Small raster source images upscale with softening. Start from an SVG or at least 512 px for crisp results.'
];

const faqItems = [
  {
    label: 'Is my image uploaded anywhere?',
    content: 'No. Resizing and file building run in this page with browser APIs. Closing the tab removes your image.'
  },
  {
    label: 'Where do the files go on my site?',
    content: 'Place favicon.ico, apple-touch-icon.png, and favicon.svg (when generated from an SVG) at the site root and paste the snippet into the head of every page.'
  },
  {
    label: 'Why three sizes inside one ICO?',
    content: 'Browsers pick the closest size for tabs, bookmarks, and shortcuts. One file serving 16, 32, and 48 px covers all three without extra requests.'
  },
  {
    label: 'My source is not square, what happens?',
    content: 'The largest centered square is used for ICO and PNG outputs. Anything outside that square is dropped, so check the previews before downloading.'
  },
  {
    label: 'When do I get a favicon.svg file?',
    content: 'Uploading an SVG source produces favicon.svg alongside favicon.ico and apple-touch-icon.png, and adds the SVG link tag to the HTML snippet. Raster uploads (PNG, JPEG, WebP, GIF) are not traced into vectors.'
  }
];
</script>

<template>
  <ToolPage
    title="Favicon Generator"
    intro="Turn an SVG or raster image into a multi-size favicon.ico, an Apple touch icon, an optional favicon.svg, and the HTML snippet to include them. Everything runs in your browser."
    :limits="limits"
    :faq="faqItems"
  >
    <UAlert
      v-if="errorMessage"
      color="error"
      variant="soft"
      icon="ph:x-circle-bold"
      title="Cannot process image"
      :description="errorMessage"
      class="mb-4 font-mono"
    />

    <ToolUpload
      v-if="!image"
      accept=".svg,.png,.jpg,.jpeg,.webp,.gif,image/svg+xml,image/png,image/jpeg,image/webp,image/gif"
      :busy="isBusy"
      busy-label="Generating favicon set..."
      label="Drop a source image or SVG here, or click to choose"
      description="SVG, PNG, JPEG, WebP, or GIF. Square works best, 512 px or larger for raster images."
      @select="onUploadSelect"
    />

    <div v-else>
      <div
        v-if="favicon"
        class="mt-6"
      >
        <h2 class="text-sm font-medium text-toned">
          Previews at real sizes
        </h2>
        <div class="mt-3 flex flex-wrap items-end gap-6 rounded-xl border border-default bg-elevated p-4">
          <div
            v-for="size in ICO_SIZES"
            :key="size"
            class="flex flex-col items-center gap-1.5"
          >
            <img
              :src="favicon.icoUrl"
              :alt="`Favicon preview at ${size} pixels`"
              :width="size"
              :height="size"
              class="rounded-sm"
            >
            <span class="font-mono text-xs text-muted">{{ size }}px</span>
          </div>
          <div
            v-if="favicon.svg"
            class="flex flex-col items-center gap-1.5"
          >
            <img
              :src="favicon.svg.url"
              alt="SVG favicon preview"
              width="48"
              height="48"
              class="size-12 rounded-sm object-contain"
            >
            <span class="font-mono text-xs text-muted">SVG</span>
          </div>
          <div
            v-for="png in favicon.pngs"
            :key="png.size"
            class="flex flex-col items-center gap-1.5"
          >
            <img
              :src="png.url"
              :alt="`Apple touch icon preview at ${png.size} pixels`"
              :width="96"
              :height="96"
              class="rounded-xl"
            >
            <span class="font-mono text-xs text-muted">{{ png.size }}px touch</span>
          </div>
        </div>

        <div class="mt-4 flex flex-wrap gap-2">
          <UButton
            color="primary"
            icon="ph:download-simple-bold"
            label="Download favicon.ico"
            class="min-h-8.5"
            @click="downloadIco"
          />
          <UButton
            v-if="favicon.svg"
            variant="outline"
            color="neutral"
            icon="ph:download-simple-bold"
            label="Download favicon.svg"
            class="min-h-8.5"
            @click="downloadSvg"
          />
          <UButton
            variant="outline"
            color="neutral"
            icon="ph:download-simple-bold"
            :label="`Download apple-touch-icon.png (${APPLE_TOUCH_SIZE}px)`"
            class="min-h-8.5"
            @click="downloadAppleTouch"
          />
          <UButton
            variant="outline"
            color="neutral"
            icon="ph:x-bold"
            label="Remove image"
            class="min-h-8.5"
            @click="removeImage"
          />
        </div>

        <div class="mt-6 mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-sm font-medium text-highlighted">
            HTML snippet
          </h2>
          <UButton
            variant="outline"
            color="neutral"
            size="sm"
            icon="ph:copy-simple-bold"
            label="Copy HTML snippet"
            class="min-h-8.5 px-3"
            @click="copyHtml"
          />
        </div>
        <CodeBlock
          :code="favicon.html"
          lang="html"
          compact
        />
      </div>
      <div
        v-else-if="isBusy"
        class="mt-6"
        aria-label="Generating favicon set"
      >
        <USkeleton class="h-32 w-full" />
      </div>
    </div>
  </ToolPage>
</template>
