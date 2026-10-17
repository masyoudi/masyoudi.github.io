<script setup lang="ts">
import {
  generateBatchUuids,
  inspectUuid,
  type UuidVersionChoice,
  type UuidEnclosure,
  type UuidInspection
} from '~/utils/tools/uuid';
import { copyToClipboard, readFromClipboard } from '~/utils/clipboard';
import { downloadTextFile } from '~/utils/tools/download';

const activeTab = ref<'generate' | 'inspect'>('generate');

// Generation state
const selectedVersion = ref<UuidVersionChoice>('v4');
const batchCount = ref<number>(5);
const includeHyphens = ref<boolean>(true);
const useUppercase = ref<boolean>(false);
const enclosure = ref<UuidEnclosure>('none');
const generatedList = ref<string[]>([]);

const versionOptions = [
  { label: 'UUID v4 (Random)', value: 'v4' as UuidVersionChoice },
  { label: 'UUID v7 (Time-ordered)', value: 'v7' as UuidVersionChoice },
  { label: 'Nil UUID (All zeros)', value: 'nil' as UuidVersionChoice }
];

const countOptions = [
  { label: '1 UUID', value: 1 },
  { label: '5 UUIDs', value: 5 },
  { label: '10 UUIDs', value: 10 },
  { label: '25 UUIDs', value: 25 },
  { label: '50 UUIDs', value: 50 }
];

const enclosureOptions = [
  { label: 'None', value: 'none' as UuidEnclosure },
  { label: '{...} Braces', value: 'braces' as UuidEnclosure },
  { label: '"..." Quotes', value: 'quotes' as UuidEnclosure }
];

function regenerate() {
  generatedList.value = generateBatchUuids(selectedVersion.value, batchCount.value, {
    hyphens: includeHyphens.value,
    uppercase: useUppercase.value,
    enclosure: enclosure.value
  });
}

onMounted(() => {
  regenerate();
});

watch([selectedVersion, batchCount, includeHyphens, useUppercase, enclosure], () => {
  regenerate();
});

async function copyAllUuids() {
  if (generatedList.value.length === 0) {
    return;
  }
  await copyToClipboard(generatedList.value.join('\n'), `${generatedList.value.length} UUIDs`);
}

function downloadUuids() {
  if (generatedList.value.length === 0) {
    return;
  }
  downloadTextFile(`uuids-${selectedVersion.value}.txt`, generatedList.value.join('\n'));
}

// Inspector state
const inspectInput = ref('019294e0-7c2a-71b3-8d9e-5b8f2c3a4e5f');

const inspection = computed<UuidInspection | null>(() => {
  if (!inspectInput.value.trim()) {
    return null;
  }
  return inspectUuid(inspectInput.value);
});

function loadExample(ver: 'v4' | 'v7' | 'v1' | 'nil') {
  if (ver === 'v4') {
    inspectInput.value = 'f47ac10b-58cc-4372-a567-0e02b2c3d479';
  }
  else if (ver === 'v7') {
    inspectInput.value = '019294e0-7c2a-71b3-8d9e-5b8f2c3a4e5f';
  }
  else if (ver === 'v1') {
    inspectInput.value = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';
  }
  else {
    inspectInput.value = '00000000-0000-0000-0000-000000000000';
  }
}

async function pasteToInspect() {
  const text = await readFromClipboard();
  if (text !== null) {
    inspectInput.value = text;
  }
}

function clearInspect() {
  inspectInput.value = '';
}

const limits = [
  'UUID v4 generation uses the browser cryptographically secure pseudo-random number generator (crypto.getRandomValues). The collision probability is approximately 1 in 2^122.',
  'UUID v7 encodes timestamps with 48-bit millisecond resolution following RFC 9562. Sub-millisecond ordering uses 12-bit monotonic counters.',
  'All UUID generation and inspection runs strictly inside your local browser. Nothing is ever sent to a server.'
];

const faqItems = [
  {
    label: 'What is the difference between UUID v4 and UUID v7?',
    content: 'UUID v4 consists of 122 purely random bits. Because it is completely random, inserting millions of v4 UUIDs into database indexes causes random I/O and B-tree page fragmentation. UUID v7 solves this by placing a 48-bit Unix epoch timestamp at the front, creating natural time-ordered clustering for database primary keys while remaining globally unique.'
  },
  {
    label: 'What is RFC 9562?',
    content: 'Published in 2024 by the IETF, RFC 9562 is the modern standards document that obsoletes RFC 4122. It formally defines UUID versions 6, 7, and 8, and standardizes time-ordered UUIDs for modern distributed computing.'
  },
  {
    label: 'Can I extract the creation time from any UUID?',
    content: 'Only time-based versions embed a timestamp: Version 7 embeds a standard Unix epoch timestamp in milliseconds, while Version 1 and Version 6 embed Gregorian 100-nanosecond intervals. Version 4 (random) and Version 3/5 (name-based hashes) do not contain timestamp information.'
  },
  {
    label: 'Are UUIDs guaranteed to be unique?',
    content: 'Technically no, but the probability of a duplicate is so tiny that it is considered practically impossible. Generating 1 billion UUID v4s every second for 85 years would yield only a 50% chance of a single collision.'
  }
];
</script>

<template>
  <ToolPage
    title="UUID Generator and Inspector"
    intro="Generate cryptographically secure random v4 UUIDs, time-ordered v7 UUIDs, or bulk batches with custom formatting. Paste any UUID to inspect its RFC 9562 version, variant, and embedded timestamp. Everything runs in your browser."
    :limits="limits"
    :faq="faqItems"
  >
    <!-- Workflow Tabs -->
    <div class="mb-6 flex flex-wrap gap-2 border-b border-default pb-3">
      <UButton
        :variant="activeTab === 'generate' ? 'solid' : 'outline'"
        :color="activeTab === 'generate' ? 'primary' : 'neutral'"
        size="md"
        icon="ph:plus-bold"
        label="Generate UUIDs"
        class="min-h-8.5 px-3.5"
        @click="activeTab = 'generate'"
      />
      <UButton
        :variant="activeTab === 'inspect' ? 'solid' : 'outline'"
        :color="activeTab === 'inspect' ? 'primary' : 'neutral'"
        size="md"
        icon="ph:magnifying-glass-bold"
        label="Inspect UUID"
        class="min-h-8.5 px-3.5"
        @click="activeTab = 'inspect'"
      />
    </div>

    <!-- TAB 1: GENERATE UUIDS -->
    <div v-if="activeTab === 'generate'">
      <div class="glass-soft rounded-xl border border-default p-4 sm:p-5">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-default pb-3">
          <h2 class="text-sm font-semibold text-highlighted">
            Generation Parameters
          </h2>
          <div class="flex flex-wrap items-center gap-1.5">
            <UButton
              color="primary"
              size="sm"
              icon="ph:arrow-counter-clockwise-bold"
              label="Regenerate"
              class="min-h-8.5 px-3"
              @click="regenerate"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:copy-simple-bold"
              label="Copy all"
              class="min-h-8.5 px-3"
              @click="copyAllUuids"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:download-simple-bold"
              label="Download .txt"
              class="min-h-8.5 px-3"
              @click="downloadUuids"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <UFormField label="Version">
            <USelect
              v-model="selectedVersion"
              :items="versionOptions"
              class="w-full font-mono text-xs"
            />
          </UFormField>

          <UFormField label="Quantity">
            <USelect
              v-model="batchCount"
              :items="countOptions"
              class="w-full font-mono text-xs"
            />
          </UFormField>

          <UFormField label="Enclosure">
            <USelect
              v-model="enclosure"
              :items="enclosureOptions"
              class="w-full font-mono text-xs"
            />
          </UFormField>

          <UFormField label="Options">
            <div class="flex h-10 flex-wrap items-center gap-x-4 gap-y-1">
              <UCheckbox
                v-model="includeHyphens"
                label="Hyphens"
              />
              <UCheckbox
                v-model="useUppercase"
                label="Uppercase"
              />
            </div>
          </UFormField>
        </div>
      </div>

      <!-- Generated Results List -->
      <section
        aria-label="Generated UUIDs"
        class="glass-soft mt-6 rounded-xl border border-default p-4 sm:p-5"
      >
        <div class="mb-3 flex items-baseline justify-between border-b border-default pb-2.5">
          <span class="font-mono text-xs font-medium text-muted">
            Generated {{ generatedList.length }} {{ generatedList.length === 1 ? 'UUID' : 'UUIDs' }}
          </span>
          <span class="font-mono text-2xs text-toned">
            RFC 9562 {{ selectedVersion.toUpperCase() }}
          </span>
        </div>

        <div class="space-y-2 font-mono text-sm">
          <div
            v-for="(uuid, idx) in generatedList"
            :key="idx"
            class="group flex items-center justify-between gap-3 rounded-lg border border-default bg-elevated/40 px-3.5 py-2 transition-colors hover:bg-elevated/70"
          >
            <span class="truncate font-mono text-sm tracking-tight text-highlighted">
              {{ uuid }}
            </span>
            <UButton
              variant="ghost"
              color="neutral"
              size="xs"
              icon="ph:copy-simple-bold"
              aria-label="Copy this UUID"
              class="min-h-8.5 shrink-0 px-2 text-xs opacity-80 group-hover:opacity-100"
              @click="copyToClipboard(uuid, 'UUID')"
            />
          </div>
        </div>
      </section>
    </div>

    <!-- TAB 2: INSPECT UUID -->
    <div v-else-if="activeTab === 'inspect'">
      <div class="glass-soft rounded-xl border border-default p-4 sm:p-5">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <label
            for="uuid-inspect-field"
            class="text-sm font-medium text-highlighted"
          >
            Enter UUID to Inspect
          </label>
          <div class="flex flex-wrap items-center gap-1.5">
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:file-bold"
              label="v4 ex."
              class="min-h-8.5 px-2.5"
              @click="loadExample('v4')"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:file-bold"
              label="v7 ex."
              class="min-h-8.5 px-2.5"
              @click="loadExample('v7')"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:file-bold"
              label="v1 ex."
              class="min-h-8.5 px-2.5"
              @click="loadExample('v1')"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:clipboard-bold"
              label="Paste"
              class="min-h-8.5 px-2.5"
              @click="pasteToInspect"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:x-bold"
              label="Clear"
              class="min-h-8.5 px-2.5"
              :disabled="!inspectInput"
              @click="clearInspect"
            />
          </div>
        </div>

        <UInput
          id="uuid-inspect-field"
          v-model="inspectInput"
          placeholder="Paste any UUID (e.g. 019294e0-7c2a-71b3-8d9e-5b8f2c3a4e5f)"
          size="lg"
          class="w-full font-mono"
        />

        <UAlert
          v-if="inspection && !inspection.isValid"
          color="error"
          variant="soft"
          icon="ph:x-circle-bold"
          title="Invalid UUID format"
          description="Input must contain exactly 32 hexadecimal characters (128 bits), optionally separated by standard 8-4-4-4-12 hyphens."
          class="mt-3 font-mono"
        />
      </div>

      <!-- Inspection Breakdown -->
      <div
        v-if="inspection && inspection.isValid"
        class="mt-6 space-y-6"
      >
        <section
          aria-label="UUID Details"
          class="glass-soft rounded-xl border border-default p-4 sm:p-5"
        >
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-default pb-3">
            <div class="flex items-center gap-2">
              <h3 class="text-sm font-semibold text-highlighted">
                Inspection Report
              </h3>
              <span class="rounded bg-success/15 px-2 py-0.5 font-mono text-xs font-semibold text-success">
                Valid RFC 9562
              </span>
            </div>
            <UButton
              variant="outline"
              color="neutral"
              size="xs"
              icon="ph:copy-simple-bold"
              label="Copy normalized"
              class="min-h-8.5 px-2.5 text-xs"
              @click="copyToClipboard(inspection.normalized, 'Normalized UUID')"
            />
          </div>

          <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <!-- Version Card -->
            <div class="rounded-lg border border-default bg-elevated/40 p-4">
              <span class="font-mono text-xs font-medium text-muted">Version</span>
              <p class="mt-1 font-mono text-base font-bold text-highlighted">
                {{ inspection.versionName }}
              </p>
              <p class="mt-1 text-xs text-toned">
                Identified by nibble 13 of the 128-bit payload.
              </p>
            </div>

            <!-- Variant Card -->
            <div class="rounded-lg border border-default bg-elevated/40 p-4">
              <span class="font-mono text-xs font-medium text-muted">Variant</span>
              <p class="mt-1 font-mono text-base font-bold text-highlighted">
                {{ inspection.variant }}
              </p>
              <p class="mt-1 text-xs text-toned">
                Standard layout conforming to RFC 9562 and RFC 4122.
              </p>
            </div>
          </div>

          <!-- Timestamp Extracted Card (for v7 or v1) -->
          <div
            v-if="inspection.timestampFormatted"
            class="mt-4 rounded-lg border border-primary/30 bg-primary/5 p-4 dark:border-primary/20 dark:bg-primary/10"
          >
            <div class="flex items-baseline justify-between">
              <span class="font-mono text-xs font-semibold text-primary dark:text-primary-300">
                Embedded Creation Timestamp
              </span>
              <UButton
                variant="ghost"
                color="primary"
                size="xs"
                icon="ph:copy-simple-bold"
                label="Copy timestamp"
                class="min-h-8.5 px-2 text-xs"
                @click="copyToClipboard(inspection.timestamp?.toISOString() || '', 'Timestamp')"
              />
            </div>
            <p class="mt-1 font-mono text-base font-bold text-highlighted">
              {{ inspection.timestampFormatted }}
            </p>
            <p class="mt-1 text-xs text-toned">
              Extracted directly from the high timestamp bits of this time-ordered UUID.
            </p>
          </div>

          <!-- Format Variations Table -->
          <div class="mt-4 overflow-hidden rounded-lg border border-default">
            <div class="bg-elevated/80 px-4 py-2 font-mono text-xs font-medium text-muted">
              Standard Format Representations
            </div>
            <div class="divide-y divide-default bg-elevated/30">
              <div class="flex flex-wrap items-center justify-between px-4 py-2.5">
                <span class="font-mono text-xs text-toned">Canonical Hyphenated</span>
                <div class="flex items-center gap-2">
                  <span class="font-mono text-xs text-highlighted">{{ inspection.normalized }}</span>
                  <UButton
                    variant="ghost"
                    color="neutral"
                    size="xs"
                    icon="ph:copy-simple-bold"
                    aria-label="Copy canonical"
                    class="min-h-8.5 px-2"
                    @click="copyToClipboard(inspection.normalized, 'Canonical UUID')"
                  />
                </div>
              </div>
              <div class="flex flex-wrap items-center justify-between px-4 py-2.5">
                <span class="font-mono text-xs text-toned">Compact Hex (no hyphens)</span>
                <div class="flex items-center gap-2">
                  <span class="font-mono text-xs text-highlighted">{{ inspection.cleanHex }}</span>
                  <UButton
                    variant="ghost"
                    color="neutral"
                    size="xs"
                    icon="ph:copy-simple-bold"
                    aria-label="Copy compact hex"
                    class="min-h-8.5 px-2"
                    @click="copyToClipboard(inspection.cleanHex, 'Compact hex')"
                  />
                </div>
              </div>
              <div class="flex flex-wrap items-center justify-between px-4 py-2.5">
                <span class="font-mono text-xs text-toned">Uppercase Format</span>
                <div class="flex items-center gap-2">
                  <span class="font-mono text-xs text-highlighted">{{ inspection.normalized.toUpperCase() }}</span>
                  <UButton
                    variant="ghost"
                    color="neutral"
                    size="xs"
                    icon="ph:copy-simple-bold"
                    aria-label="Copy uppercase"
                    class="min-h-8.5 px-2"
                    @click="copyToClipboard(inspection.normalized.toUpperCase(), 'Uppercase UUID')"
                  />
                </div>
              </div>
              <div class="flex flex-wrap items-center justify-between px-4 py-2.5">
                <span class="font-mono text-xs text-toned">URN URI Format</span>
                <div class="flex items-center gap-2">
                  <span class="font-mono text-xs text-highlighted">urn:uuid:{{ inspection.normalized }}</span>
                  <UButton
                    variant="ghost"
                    color="neutral"
                    size="xs"
                    icon="ph:copy-simple-bold"
                    aria-label="Copy URN"
                    class="min-h-8.5 px-2"
                    @click="copyToClipboard(`urn:uuid:${inspection.normalized}`, 'URN format')"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div
        v-else-if="!inspectInput"
        class="mt-6 flex min-h-36 items-center justify-center rounded-xl border border-dashed border-accented bg-elevated/40 p-6 text-center text-sm text-muted"
      >
        <p>Enter a UUID above to inspect its version, variant, and metadata.</p>
      </div>
    </div>
  </ToolPage>
</template>
