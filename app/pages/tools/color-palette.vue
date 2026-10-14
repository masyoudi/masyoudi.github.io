<script setup lang="ts">
import { extractPalette, loadPaletteImage, mapClickToNatural, pickPixel } from '~/utils/tools/color-palette';
import { copyToClipboard } from '~/utils/tools/clipboard';
import type { PaletteColor } from '~/utils/tools/color-palette';
import type { LoadedImage } from '~/utils/tools/image-compress';
import { revokeImage } from '~/utils/tools/image-compress';

const image = ref<LoadedImage | null>(null);
const palette = ref<PaletteColor[]>([]);
const previewUrl = ref<string | null>(null);
const colorCount = ref(6);
const view = ref<'palette' | 'pick'>('palette');
const pickedHex = ref<string | null>(null);
const pickImage = ref<HTMLImageElement | null>(null);
const isBusy = ref(false);
const errorMessage = ref('');
const notice = ref('');

const viewItems = [
  { label: 'Auto palette', value: 'palette' },
  { label: 'Pick from image', value: 'pick' }
];

const isPaletteView = computed(() => view.value === 'palette');

const countItems = [
  { label: '4 colors', value: 4 },
  { label: '6 colors', value: 6 },
  { label: '8 colors', value: 8 }
];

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
    revokeImage(image.value);
    image.value = await loadPaletteImage(file);
    previewUrl.value = URL.createObjectURL(file);
    palette.value = await extractPalette(image.value, colorCount.value);
    notice.value = palette.value.length > 0 ? 'Palette extracted. Click a color to copy its hex.' : 'No opaque pixels found in this image.';
  }
  catch (err) {
    palette.value = [];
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

async function refreshPalette() {
  if (!image.value) {
    return;
  }
  isBusy.value = true;
  try {
    palette.value = await extractPalette(image.value, colorCount.value);
    notice.value = 'Palette refreshed.';
  }
  catch (err) {
    errorMessage.value = err instanceof Error ? err.message : 'Could not extract palette.';
  }
  finally {
    isBusy.value = false;
  }
}

async function copyHex(hex: string) {
  await copyToClipboard(hex, hex);
}

function onPickClick(event: MouseEvent) {
  if (!image.value || !pickImage.value) {
    return;
  }
  const rect = pickImage.value.getBoundingClientRect();
  const point = mapClickToNatural(
    rect.width,
    rect.height,
    image.value.width,
    image.value.height,
    event.clientX - rect.left,
    event.clientY - rect.top
  );
  if (!point) {
    notice.value = 'Clicked outside the image area.';
    return;
  }
  try {
    pickedHex.value = pickPixel(image.value.bitmap, point);
    notice.value = `Picked ${pickedHex.value}. Press Copy to put it on the clipboard.`;
  }
  catch (err) {
    notice.value = err instanceof Error ? err.message : 'Could not sample this point.';
  }
}

function removeImage() {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = null;
  }
  revokeImage(image.value);
  image.value = null;
  palette.value = [];
  errorMessage.value = '';
  notice.value = 'Image removed.';
}

watch(colorCount, () => {
  void refreshPalette();
});

onUnmounted(() => {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
  }
  revokeImage(image.value);
});

const limits = [
  'Colors are grouped by similarity, so smooth gradients collapse into a few averages instead of dozens of near-identical shades.',
  'Transparent pixels are ignored. A half-transparent logo reads as its backdrop, not its glass.',
  'The image is sampled small for speed. Tiny accent colors under a percent may disappear entirely.',
  'Hex values are averages of their group, not exact pixel picks. Use a color picker for forensic precision.',
  'Pick mode samples a 3 by 3 average around the clicked point for stability against JPEG noise.',
  'Clicks on the letterbox border around the image are ignored; only the picture itself is sampled.'
];

const faqItems = [
  {
    label: 'Is my image uploaded anywhere?',
    content: 'No. Sampling and counting run in this page with browser APIs. Closing the tab removes your image.'
  },
  {
    label: 'Why does my gradient show one color?',
    content: 'Neighboring shades are merged into their average on purpose. A palette answers what a design is made of, not every step between two stops.'
  },
  {
    label: 'Why is the percent not exact?',
    content: 'Percents come from the downscaled sample, not the full file. They rank colors reliably but should not be quoted as measurements.'
  },
  {
    label: 'My brand color is missing, why?',
    content: 'Small accents can vanish in sampling. Pick more colors or crop to the area carrying the color, then extract again.'
  },
  {
    label: 'Do you check contrast?',
    content: 'No. Copy promising pairs into a contrast checker before shipping them as text and background.'
  },
  {
    label: 'The picked color is one pixel off from the edge I clicked, why?',
    content: 'Anti-aliased edges blend two colors, and the 3 by 3 average includes both. Zoom into the image and click the flat middle of the area for the truest read.'
  }
];
</script>

<template>
  <ToolPage
    title="Color Palette Extractor"
    intro="Pull the dominant colors out of any image with shares and one-click hex copy. Everything runs in your browser."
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
        title="Cannot read image"
        :description="errorMessage"
        class="mt-2 font-mono"
      />

      <div class="mt-6 flex flex-wrap items-center gap-4">
        <img
          v-if="previewUrl && isPaletteView"
          :src="previewUrl"
          alt="Source image for palette extraction"
          class="h-24 w-24 rounded-xl border border-muted object-cover"
        >
        <UFormField label="View">
          <USelect
            v-model="view"
            :items="viewItems"
            class="w-44"
          />
        </UFormField>
        <UFormField
          v-if="isPaletteView"
          label="Colors"
        >
          <USelect
            v-model="colorCount"
            :items="countItems"
            class="w-36"
          />
        </UFormField>
        <UFormField label="&nbsp;">
          <UButton
            variant="outline"
            color="neutral"
            icon="ph:x-bold"
            label="Remove image"
            class="self-end"
            @click="removeImage"
          />
        </UFormField>
      </div>

      <div
        v-if="!isPaletteView"
        class="mt-6"
      >
        <p class="mb-1.5 text-sm font-medium text-toned">
          Click anywhere on the image to sample that point
        </p>
        <img
          v-if="previewUrl"
          ref="pickImage"
          :src="previewUrl"
          alt="Click to sample a color from this image"
          class="max-h-[28rem] w-full cursor-crosshair rounded-xl border border-muted object-contain bg-elevated"
          @click="onPickClick"
        >
        <div
          v-if="pickedHex"
          class="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-muted bg-elevated p-4"
        >
          <span
            class="block h-12 w-12 shrink-0 rounded-lg border border-muted"
            :style="{ backgroundColor: pickedHex }"
            aria-hidden="true"
          />
          <span class="font-mono text-base text-highlighted">{{ pickedHex }}</span>
          <UButton
            color="primary"
            icon="ph:copy-simple-bold"
            label="Copy hex"
            @click="copyHex(pickedHex)"
          />
        </div>
      </div>

      <div v-if="isPaletteView">
        <div
          v-if="isBusy"
          class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3"
          aria-label="Extracting palette"
        >
          <USkeleton
            v-for="n in 6"
            :key="n"
            class="h-24 w-full"
          />
        </div>
        <ul
          v-else-if="palette.length > 0"
          class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3"
          aria-label="Extracted colors"
        >
          <li
            v-for="color in palette"
            :key="color.hex"
          >
            <button
              type="button"
              :aria-label="`Copy ${color.hex}, ${color.percent} percent of image`"
              class="w-full overflow-hidden rounded-xl border border-muted text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              @click="copyHex(color.hex)"
            >
              <span
                class="block h-16 w-full"
                :style="{ backgroundColor: color.hex }"
              />
              <span class="block bg-default px-3 py-2">
                <span class="block font-mono text-sm text-highlighted">{{ color.hex }}</span>
                <span class="block text-xs text-muted">{{ color.percent }}%</span>
              </span>
            </button>
          </li>
        </ul>
        <p
          v-else
          class="mt-6 text-sm text-muted"
        >
          No colors to show. The image may be fully transparent.
        </p>
        <p class="mt-3 text-xs text-muted">
          Click a color to copy its hex value.
        </p>
      </div>
    </div>
  </ToolPage>
</template>
