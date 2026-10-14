<script setup lang="ts">
import { APPLE_TOUCH_SIZE, ICO_SIZES, generateFavicon, loadSourceImage, revokeFavicon } from '~/utils/tools/favicon';
import { copyToClipboard } from '~/utils/tools/clipboard';
import type { FaviconSet, LoadedImage } from '~/utils/tools/favicon';
import { revokeImage } from '~/utils/tools/image-compress';
import { downloadBlobFile } from '~/utils/tools/download';

const image = ref<LoadedImage | null>(null);
const favicon = ref<FaviconSet | null>(null);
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
    revokeImage(image.value);
    revokeFavicon(favicon.value);
    favicon.value = null;
    image.value = await loadSourceImage(file);
    favicon.value = await generateFavicon(image.value);
    notice.value = 'Favicon set generated. Download the files below.';
  }
  catch (err) {
    errorMessage.value = err instanceof Error ? err.message : 'Could not process this image.';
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

function removeImage() {
  revokeImage(image.value);
  revokeFavicon(favicon.value);
  image.value = null;
  favicon.value = null;
  errorMessage.value = '';
  notice.value = 'Image removed.';
}

function downloadIco() {
  if (!favicon.value) {
    return;
  }
  downloadBlobFile('favicon.ico', favicon.value.ico);
  notice.value = 'Downloaded favicon.ico.';
}

function downloadAppleTouch() {
  const png = favicon.value?.pngs[0];
  if (!png) {
    return;
  }
  downloadBlobFile('apple-touch-icon.png', png.blob);
  notice.value = 'Downloaded apple-touch-icon.png.';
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
  'Non-square images are center-cropped to a square. Important edges near the border may be cut; crop first for full control.',
  'The ICO file holds 16, 32, and 48 px PNG-compressed images. Very old browsers that need BMP-encoded icons are not covered.',
  'GIF input keeps the first frame only. Transparency is preserved where the format supports it.',
  'Small source images upscale with softening. Start from at least 512 px for crisp results.'
];

const faqItems = [
  {
    label: 'Is my image uploaded anywhere?',
    content: 'No. Resizing and file building run in this page with browser APIs. Closing the tab removes your image.'
  },
  {
    label: 'Where do the files go on my site?',
    content: 'Place favicon.ico and apple-touch-icon.png at the site root and paste the snippet into the head of every page. Most browsers and Apple devices look there by convention.'
  },
  {
    label: 'Why three sizes inside one ICO?',
    content: 'Browsers pick the closest size for tabs, bookmarks, and shortcuts. One file serving 16, 32, and 48 px covers all three without extra requests.'
  },
  {
    label: 'My source is not square, what happens?',
    content: 'The largest centered square is used. Anything outside that square is dropped, so check the previews before downloading.'
  },
  {
    label: 'Why is there no SVG favicon?',
    content: 'SVG favicons need a vector source, and converting pixels to vectors is tracing, not resizing. Export SVG from your design tool instead.'
  }
];
</script>

<template>
  <ToolPage
    title="Favicon Generator"
    intro="Turn one image into a multi-size favicon.ico, an Apple touch icon, and the HTML snippet to include them. Everything runs in your browser."
    :notice="notice"
    :limits="limits"
    :faq="faqItems"
  >
    <ToolUpload
      v-if="!image"
      accept="image/jpeg,image/png,image/webp,image/gif"
      :busy="isBusy"
      busy-label="Generating favicon set..."
      label="Drop a source image here or click to choose"
      description="JPEG, PNG, WebP, or GIF. Square works best, 512 px or larger."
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

      <div
        v-if="favicon"
        class="mt-6"
      >
        <h2 class="text-sm font-medium text-toned">
          Previews at real sizes
        </h2>
        <div class="mt-3 flex flex-wrap items-end gap-6 rounded-xl border border-muted bg-elevated p-4">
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
            icon="ph:file-bold"
            label="Download favicon.ico"
            @click="downloadIco"
          />
          <UButton
            variant="outline"
            color="neutral"
            icon="ph:file-bold"
            :label="`Download apple-touch-icon.png (${APPLE_TOUCH_SIZE}px)`"
            @click="downloadAppleTouch"
          />
          <UButton
            variant="outline"
            color="neutral"
            icon="ph:copy-simple-bold"
            label="Copy HTML snippet"
            @click="copyHtml"
          />
          <UButton
            variant="outline"
            color="neutral"
            icon="ph:x-bold"
            label="Remove image"
            @click="removeImage"
          />
        </div>

        <h2 class="mb-1.5 mt-6 text-sm font-medium text-toned">
          HTML snippet
        </h2>
        <CodeBlock
          :code="favicon.html"
          lang="html"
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
