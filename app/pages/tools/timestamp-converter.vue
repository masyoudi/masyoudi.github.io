<script setup lang="ts">
import {
  parseTimestampInput,
  getBrowserTimezone,
  type TimestampUnit,
  type TimestampDetails
} from '~/utils/tools/timestamp';
import { copyToClipboard, readFromClipboard } from '~/utils/clipboard';

const toast = useToast();
const timezone = ref(getBrowserTimezone());

// Live Clock Ticker
const liveNow = ref(Date.now());
const isLivePaused = ref(false);
let timer: ReturnType<typeof setInterval> | null = null;

onMounted(() => {
  timezone.value = getBrowserTimezone();
  timer = setInterval(() => {
    if (!isLivePaused.value) {
      liveNow.value = Date.now();
    }
  }, 1000);
});

onUnmounted(() => {
  if (timer) {
    clearInterval(timer);
  }
});

function toggleLivePause() {
  isLivePaused.value = !isLivePaused.value;
  if (!isLivePaused.value) {
    liveNow.value = Date.now();
  }
}

// Mode: 'to-date' (Epoch to Date) vs 'to-epoch' (Date to Epoch)
const activeTab = ref<'to-date' | 'to-epoch'>('to-date');

// Tab 1: Epoch to Date
const timestampInput = ref(String(Math.floor(Date.now() / 1000)));
const forcedUnit = ref<TimestampUnit | 'auto'>('auto');

const parsedDetails = computed<TimestampDetails | null>(() => {
  const val = timestampInput.value.trim();
  if (!val) {
    return null;
  }
  try {
    return parseTimestampInput(val, forcedUnit.value === 'auto' ? undefined : forcedUnit.value);
  }
  catch {
    return null;
  }
});

const parsingError = computed(() => {
  const val = timestampInput.value.trim();
  if (!val) {
    return '';
  }
  try {
    parseTimestampInput(val, forcedUnit.value === 'auto' ? undefined : forcedUnit.value);
    return '';
  }
  catch (err) {
    return err instanceof Error ? err.message : 'Invalid timestamp or date format.';
  }
});

function loadSample(unitType: 'seconds' | 'milliseconds' | 'iso') {
  if (unitType === 'seconds') {
    timestampInput.value = '1760601600';
    forcedUnit.value = 'auto';
  }
  else if (unitType === 'milliseconds') {
    timestampInput.value = '1760601600000';
    forcedUnit.value = 'auto';
  }
  else {
    timestampInput.value = new Date().toISOString();
    forcedUnit.value = 'auto';
  }
}

function loadCurrentToInput() {
  timestampInput.value = String(Math.floor(Date.now() / 1000));
  forcedUnit.value = 'auto';
  activeTab.value = 'to-date';
}

async function pasteToInput() {
  const text = await readFromClipboard();
  if (text !== null) {
    timestampInput.value = text;
  }
}

function clearInput() {
  timestampInput.value = '';
}

const unitItems = [
  { label: 'Auto-detect', value: 'auto' },
  { label: 'Seconds (s)', value: 'seconds' },
  { label: 'Milliseconds (ms)', value: 'milliseconds' },
  { label: 'Microseconds (μs)', value: 'microseconds' },
  { label: 'Nanoseconds (ns)', value: 'nanoseconds' }
];

// Tab 2: Date to Epoch via DatePicker.vue & USelect
const selectedCalendarDate = ref<Date | undefined>(new Date());
const selectedHour = ref('12');
const selectedMinute = ref('00');
const selectedSecond = ref('00');
const isUtcMode = ref(false);

const hourItems = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const minuteItems = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const secondItems = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

function initializeDateInput() {
  const now = new Date();
  selectedCalendarDate.value = now;
  selectedHour.value = String(now.getHours()).padStart(2, '0');
  selectedMinute.value = String(now.getMinutes()).padStart(2, '0');
  selectedSecond.value = String(now.getSeconds()).padStart(2, '0');
}

onMounted(() => {
  initializeDateInput();
});

const dateToEpochDetails = computed<TimestampDetails | null>(() => {
  const d = selectedCalendarDate.value;
  if (!d || Number.isNaN(d.getTime())) {
    return null;
  }
  try {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = selectedHour.value;
    const mm = selectedMinute.value;
    const ss = selectedSecond.value;
    let isoCandidate: string;
    if (isUtcMode.value) {
      isoCandidate = `${y}-${m}-${day}T${hh}:${mm}:${ss}Z`;
    }
    else {
      isoCandidate = `${y}-${m}-${day}T${hh}:${mm}:${ss}`;
    }
    const parsed = new Date(isoCandidate);
    if (Number.isNaN(parsed.getTime())) {
      return null;
    }
    return parseTimestampInput(String(parsed.getTime()), 'milliseconds');
  }
  catch {
    return null;
  }
});

function applyPreset(preset: 'now' | 'startOfDay' | 'endOfDay' | 'startOfMonth' | 'startOfYear') {
  if (preset === 'now') {
    initializeDateInput();
  }
  else if (preset === 'startOfDay') {
    selectedHour.value = '00';
    selectedMinute.value = '00';
    selectedSecond.value = '00';
  }
  else if (preset === 'endOfDay') {
    selectedHour.value = '23';
    selectedMinute.value = '59';
    selectedSecond.value = '59';
  }
  else if (preset === 'startOfMonth') {
    if (selectedCalendarDate.value) {
      selectedCalendarDate.value = new Date(selectedCalendarDate.value.getFullYear(), selectedCalendarDate.value.getMonth(), 1);
    }
    selectedHour.value = '00';
    selectedMinute.value = '00';
    selectedSecond.value = '00';
  }
  else if (preset === 'startOfYear') {
    if (selectedCalendarDate.value) {
      selectedCalendarDate.value = new Date(selectedCalendarDate.value.getFullYear(), 0, 1);
    }
    selectedHour.value = '00';
    selectedMinute.value = '00';
    selectedSecond.value = '00';
  }
  toast.add({
    title: 'Preset applied',
    description: `Set date to ${preset}.`,
    color: 'neutral',
    duration: 2000
  });
}

const limits = [
  'JavaScript Date objects operate on integer milliseconds from -8,640,000,000,000,000 to +8,640,000,000,000,000 ms (approximately 100,000,000 days before and after 1970).',
  'Unix time omits leap seconds by definition (POSIX standard). Each day is counted as exactly 86,400 seconds.',
  'Local timezone calculations rely on your browser configuration and the local operating system timezone database.'
];

const faqItems = [
  {
    label: 'Why do timestamps have different numbers of digits?',
    content: 'Unix timestamps historically counted seconds (10 digits). Modern APIs in JavaScript, Java, and databases often use milliseconds (13 digits), while systems programming languages like Go, Rust, or Python sometimes use microseconds (16 digits) or nanoseconds (19 digits). This tool automatically detects the precision based on digit count.'
  },
  {
    label: 'What is the Year 2038 problem?',
    content: 'On January 19, 2038 at 03:14:07 UTC, 32-bit signed integer seconds will overflow past 2,147,483,647. Modern 64-bit systems and JavaScript numbers (64-bit float with 53-bit integer precision) are safe until year 285,426.'
  },
  {
    label: 'Does this tool send my timestamps or dates to a server?',
    content: 'No. All calculations run completely inside your browser using standard JavaScript Date APIs and Intl formatting. Nothing is uploaded anywhere.'
  },
  {
    label: 'How does automatic unit detection work?',
    content: 'Values below 300 billion are treated as seconds (covering past 1970 through year 11400). Values up to 300 trillion are treated as milliseconds, up to 300 quadrillion as microseconds, and larger numbers as nanoseconds.'
  }
];
</script>

<template>
  <ToolPage
    title="Unix Timestamp & Date Inspector"
    intro="Inspect Unix epoch timestamps with automatic precision detection (seconds, milliseconds, microseconds, nanoseconds), convert to UTC and local dates, or turn calendar dates back into epoch numbers. Everything runs in your browser."
    :limits="limits"
    :faq="faqItems"
  >
    <!-- Live Clock Banner -->
    <section
      aria-label="Current Unix Timestamp"
      class="glass-soft mb-8 rounded-xl border border-default p-4 sm:p-5"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <span
            class="relative flex size-2.5"
            aria-hidden="true"
          >
            <span
              v-if="!isLivePaused"
              class="absolute inline-flex size-full animate-ping rounded-full bg-success opacity-75"
            />
            <span
              class="relative inline-flex size-2.5 rounded-full"
              :class="isLivePaused ? 'bg-muted' : 'bg-success'"
            />
          </span>
          <h2 class="text-xs font-semibold uppercase tracking-wider text-muted">
            Current Epoch Time
          </h2>
          <span
            v-if="isLivePaused"
            class="rounded bg-elevated px-1.5 py-0.5 font-mono text-2xs text-toned"
          >
            Paused
          </span>
        </div>

        <div class="flex items-center gap-1.5">
          <UButton
            variant="outline"
            color="neutral"
            size="xs"
            :icon="isLivePaused ? 'ph:pause-bold' : 'ph:play-bold'"
            :label="isLivePaused ? 'Resume' : 'Pause'"
            class="min-h-8.5 px-2.5"
            @click="toggleLivePause"
          />
          <UButton
            variant="outline"
            color="neutral"
            size="xs"
            icon="ph:arrow-down-bold"
            label="Inspect Now"
            class="min-h-8.5 px-2.5"
            @click="loadCurrentToInput"
          />
        </div>
      </div>

      <div class="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div class="rounded-lg border border-default bg-elevated/50 p-3">
          <div class="flex items-baseline justify-between">
            <span class="font-mono text-xs text-muted">Seconds (10 digits)</span>
            <UButton
              variant="ghost"
              color="neutral"
              size="xs"
              icon="ph:copy-simple-bold"
              class="min-h-8.5 px-2 text-xs"
              label="Copy"
              @click="copyToClipboard(String(Math.floor(liveNow / 1000)), 'Epoch seconds')"
            />
          </div>
          <p class="mt-1 font-mono text-xl font-bold tracking-tight text-highlighted">
            {{ Math.floor(liveNow / 1000) }}
          </p>
        </div>

        <div class="rounded-lg border border-default bg-elevated/50 p-3">
          <div class="flex items-baseline justify-between">
            <span class="font-mono text-xs text-muted">Milliseconds (13 digits)</span>
            <UButton
              variant="ghost"
              color="neutral"
              size="xs"
              icon="ph:copy-simple-bold"
              class="min-h-8.5 px-2 text-xs"
              label="Copy"
              @click="copyToClipboard(String(liveNow), 'Epoch milliseconds')"
            />
          </div>
          <p class="mt-1 font-mono text-xl font-bold tracking-tight text-highlighted">
            {{ liveNow }}
          </p>
        </div>

        <div class="rounded-lg border border-default bg-elevated/50 p-3 sm:col-span-2 lg:col-span-1">
          <span class="font-mono text-xs text-muted">Your Browser Timezone</span>
          <p class="mt-1 font-mono text-sm font-semibold text-highlighted">
            {{ timezone.name }}
          </p>
          <p class="text-xs text-toned">
            Offset: {{ timezone.offsetFormatted }}
          </p>
        </div>
      </div>
    </section>

    <!-- Workflow Tabs -->
    <div class="mb-6 flex flex-wrap gap-2 border-b border-default pb-3">
      <UButton
        :variant="activeTab === 'to-date' ? 'solid' : 'outline'"
        :color="activeTab === 'to-date' ? 'primary' : 'neutral'"
        size="md"
        icon="ph:calendar-bold"
        label="Timestamp to Date"
        class="min-h-8.5 px-3.5"
        @click="activeTab = 'to-date'"
      />
      <UButton
        :variant="activeTab === 'to-epoch' ? 'solid' : 'outline'"
        :color="activeTab === 'to-epoch' ? 'primary' : 'neutral'"
        size="md"
        icon="ph:clock-bold"
        label="Date to Timestamp"
        class="min-h-8.5 px-3.5"
        @click="activeTab = 'to-epoch'"
      />
    </div>

    <!-- TAB 1: TIMESTAMP TO DATE -->
    <div v-if="activeTab === 'to-date'">
      <div class="glass-soft rounded-xl border border-default p-4 sm:p-5">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <label
            for="timestamp-field"
            class="text-sm font-medium text-highlighted"
          >
            Enter Timestamp or ISO Date
          </label>
          <div class="flex flex-wrap items-center gap-1.5">
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:file-bold"
              label="Seconds ex."
              class="min-h-8.5 px-2.5"
              @click="loadSample('seconds')"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:file-bold"
              label="Millis ex."
              class="min-h-8.5 px-2.5"
              @click="loadSample('milliseconds')"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:clipboard-bold"
              label="Paste"
              class="min-h-8.5 px-2.5"
              @click="pasteToInput"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:x-bold"
              label="Clear"
              class="min-h-8.5 px-2.5"
              :disabled="!timestampInput"
              @click="clearInput"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-center">
          <div class="sm:col-span-8">
            <UInput
              id="timestamp-field"
              v-model="timestampInput"
              placeholder="e.g. 1760601600 or 1760601600000"
              size="lg"
              class="w-full font-mono"
            />
          </div>
          <div class="flex items-center gap-2 sm:col-span-4">
            <span class="shrink-0 text-xs text-muted">Unit:</span>
            <USelect
              v-model="forcedUnit"
              :items="unitItems"
              size="lg"
              class="w-full font-mono text-xs"
            />
          </div>
        </div>

        <UAlert
          v-if="parsingError"
          color="error"
          variant="soft"
          icon="ph:x-circle-bold"
          title="Invalid format"
          :description="parsingError"
          class="mt-3 font-mono"
        />
      </div>

      <!-- Results Grid -->
      <div
        v-if="parsedDetails"
        class="mt-6 space-y-6"
      >
        <section
          aria-label="Date Breakdown"
          class="glass-soft rounded-xl border border-default p-4 sm:p-5"
        >
          <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-default pb-3">
            <div class="flex items-center gap-2">
              <h3 class="text-sm font-semibold text-highlighted">
                Conversion Result
              </h3>
              <span class="rounded bg-primary/10 px-2 py-0.5 font-mono text-xs font-medium text-primary dark:text-primary-300">
                Unit: {{ parsedDetails.unit }}
              </span>
            </div>
            <span class="rounded bg-elevated px-2.5 py-1 font-mono text-xs font-medium text-toned">
              {{ parsedDetails.relativeTime }}
            </span>
          </div>

          <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <!-- UTC Card -->
            <div class="rounded-lg border border-default bg-elevated/40 p-4">
              <div class="flex items-baseline justify-between">
                <span class="font-mono text-xs font-medium text-muted">ISO 8601 (UTC)</span>
                <UButton
                  variant="ghost"
                  color="neutral"
                  size="xs"
                  icon="ph:copy-simple-bold"
                  label="Copy"
                  class="min-h-8.5 px-2 text-xs"
                  @click="copyToClipboard(parsedDetails.isoUtc, 'ISO 8601')"
                />
              </div>
              <p class="mt-1 font-mono text-sm font-semibold text-highlighted">
                {{ parsedDetails.isoUtc }}
              </p>
              <p class="mt-2 font-mono text-xs text-toned">
                {{ parsedDetails.utcString }}
              </p>
            </div>

            <!-- Local Card -->
            <div class="rounded-lg border border-default bg-elevated/40 p-4">
              <div class="flex items-baseline justify-between">
                <span class="font-mono text-xs font-medium text-muted">Local Time ({{ timezone.offsetFormatted }})</span>
                <UButton
                  variant="ghost"
                  color="neutral"
                  size="xs"
                  icon="ph:copy-simple-bold"
                  label="Copy"
                  class="min-h-8.5 px-2 text-xs"
                  @click="copyToClipboard(parsedDetails.localString, 'Local time')"
                />
              </div>
              <p class="mt-1 font-mono text-sm font-semibold text-highlighted">
                {{ parsedDetails.localString }}
              </p>
              <p class="mt-2 font-mono text-xs text-toned">
                {{ timezone.name }}
              </p>
            </div>
          </div>

          <!-- All Epoch Units Table -->
          <div class="mt-4 overflow-hidden rounded-lg border border-default">
            <div class="bg-elevated/80 px-4 py-2 font-mono text-xs font-medium text-muted">
              Epoch Representations
            </div>
            <div class="divide-y divide-default bg-elevated/30">
              <div class="flex flex-wrap items-center justify-between px-4 py-2.5">
                <span class="font-mono text-xs text-toned">Seconds</span>
                <div class="flex items-center gap-2">
                  <span class="font-mono text-sm font-medium text-highlighted">{{ parsedDetails.epochSeconds }}</span>
                  <UButton
                    variant="ghost"
                    color="neutral"
                    size="xs"
                    icon="ph:copy-simple-bold"
                    class="min-h-8.5 px-2"
                    @click="copyToClipboard(String(parsedDetails.epochSeconds), 'Seconds')"
                  />
                </div>
              </div>
              <div class="flex flex-wrap items-center justify-between px-4 py-2.5">
                <span class="font-mono text-xs text-toned">Milliseconds</span>
                <div class="flex items-center gap-2">
                  <span class="font-mono text-sm font-medium text-highlighted">{{ parsedDetails.epochMilliseconds }}</span>
                  <UButton
                    variant="ghost"
                    color="neutral"
                    size="xs"
                    icon="ph:copy-simple-bold"
                    class="min-h-8.5 px-2"
                    @click="copyToClipboard(String(parsedDetails.epochMilliseconds), 'Milliseconds')"
                  />
                </div>
              </div>
              <div class="flex flex-wrap items-center justify-between px-4 py-2.5">
                <span class="font-mono text-xs text-toned">Microseconds</span>
                <div class="flex items-center gap-2">
                  <span class="font-mono text-sm font-medium text-highlighted">{{ parsedDetails.epochMicroseconds }}</span>
                  <UButton
                    variant="ghost"
                    color="neutral"
                    size="xs"
                    icon="ph:copy-simple-bold"
                    class="min-h-8.5 px-2"
                    @click="copyToClipboard(parsedDetails.epochMicroseconds, 'Microseconds')"
                  />
                </div>
              </div>
              <div class="flex flex-wrap items-center justify-between px-4 py-2.5">
                <span class="font-mono text-xs text-toned">Nanoseconds</span>
                <div class="flex items-center gap-2">
                  <span class="font-mono text-sm font-medium text-highlighted">{{ parsedDetails.epochNanoseconds }}</span>
                  <UButton
                    variant="ghost"
                    color="neutral"
                    size="xs"
                    icon="ph:copy-simple-bold"
                    class="min-h-8.5 px-2"
                    @click="copyToClipboard(parsedDetails.epochNanoseconds, 'Nanoseconds')"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Calendar Metadata Pills -->
          <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-5">
            <div class="rounded-lg border border-default bg-elevated/40 p-2.5 text-center">
              <span class="font-mono text-2xs text-muted">Weekday</span>
              <p class="font-mono text-sm font-semibold text-highlighted">
                {{ parsedDetails.weekdayName }}
              </p>
            </div>
            <div class="rounded-lg border border-default bg-elevated/40 p-2.5 text-center">
              <span class="font-mono text-2xs text-muted">Day of Year</span>
              <p class="font-mono text-sm font-semibold text-highlighted">
                {{ parsedDetails.dayOfYear }} / {{ parsedDetails.isLeapYear ? 366 : 365 }}
              </p>
            </div>
            <div class="rounded-lg border border-default bg-elevated/40 p-2.5 text-center">
              <span class="font-mono text-2xs text-muted">ISO Week</span>
              <p class="font-mono text-sm font-semibold text-highlighted">
                Week {{ parsedDetails.weekNumber }}
              </p>
            </div>
            <div class="rounded-lg border border-default bg-elevated/40 p-2.5 text-center">
              <span class="font-mono text-2xs text-muted">Leap Year</span>
              <p class="font-mono text-sm font-semibold text-highlighted">
                {{ parsedDetails.isLeapYear ? 'Yes' : 'No' }}
              </p>
            </div>
            <div class="col-span-2 rounded-lg border border-default bg-elevated/40 p-2.5 text-center sm:col-span-1">
              <span class="font-mono text-2xs text-muted">Unix Days</span>
              <p class="font-mono text-sm font-semibold text-highlighted">
                Day {{ parsedDetails.unixDays }}
              </p>
            </div>
          </div>
        </section>
      </div>

      <div
        v-else-if="!timestampInput"
        class="mt-6 flex min-h-36 items-center justify-center rounded-xl border border-dashed border-accented bg-elevated/40 p-6 text-center text-sm text-muted"
      >
        <p>Enter an epoch timestamp above to inspect its dates and precision.</p>
      </div>
    </div>

    <!-- TAB 2: DATE TO TIMESTAMP -->
    <div v-else-if="activeTab === 'to-epoch'">
      <div class="glass-soft rounded-xl border border-default p-4 sm:p-5">
        <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
          <label class="text-sm font-medium text-highlighted">
            Select Calendar Date & Time
          </label>
          <div class="flex flex-wrap items-center gap-1.5">
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              label="Now"
              class="min-h-8.5 px-2.5"
              @click="applyPreset('now')"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              label="Start of Day"
              class="min-h-8.5 px-2.5"
              @click="applyPreset('startOfDay')"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              label="End of Day"
              class="min-h-8.5 px-2.5"
              @click="applyPreset('endOfDay')"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              label="1st of Month"
              class="min-h-8.5 px-2.5"
              @click="applyPreset('startOfMonth')"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-end">
          <!-- Date Picker via DatePicker.vue (DD/MM/YYYY with calendar popover) -->
          <div class="lg:col-span-5">
            <UFormField label="Date (DD/MM/YYYY)">
              <DatePicker
                v-model="selectedCalendarDate"
                trailing-icon="ph:calendar-bold"
                clear-icon="ph:x-bold"
                placeholder="DD/MM/YYYY"
                class="w-full font-mono text-sm"
              />
            </UFormField>
          </div>

          <!-- Time Picker via USelect (Hour, Minute, Second) -->
          <div class="lg:col-span-4">
            <span class="mb-1.5 block font-mono text-xs font-medium text-muted">
              Time (Hour / Minute / Second)
            </span>
            <div class="grid grid-cols-3 gap-2">
              <UFormField label="Hour">
                <USelect
                  v-model="selectedHour"
                  :items="hourItems"
                  class="w-full font-mono text-xs"
                />
              </UFormField>
              <UFormField label="Min">
                <USelect
                  v-model="selectedMinute"
                  :items="minuteItems"
                  class="w-full font-mono text-xs"
                />
              </UFormField>
              <UFormField label="Sec">
                <USelect
                  v-model="selectedSecond"
                  :items="secondItems"
                  class="w-full font-mono text-xs"
                />
              </UFormField>
            </div>
          </div>

          <!-- Timezone Switcher -->
          <div class="lg:col-span-3">
            <span class="mb-1.5 block font-mono text-xs font-medium text-muted">
              Timezone Reference
            </span>
            <div class="flex items-center gap-2">
              <UButton
                :variant="!isUtcMode ? 'solid' : 'outline'"
                :color="!isUtcMode ? 'primary' : 'neutral'"
                size="sm"
                label="Local"
                class="min-h-8.5 flex-1 px-3"
                @click="isUtcMode = false"
              />
              <UButton
                :variant="isUtcMode ? 'solid' : 'outline'"
                :color="isUtcMode ? 'primary' : 'neutral'"
                size="sm"
                label="UTC"
                class="min-h-8.5 flex-1 px-3"
                @click="isUtcMode = true"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Generated Results -->
      <div
        v-if="dateToEpochDetails"
        class="glass-soft mt-6 rounded-xl border border-default p-4 sm:p-5"
      >
        <div class="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-default pb-3">
          <h3 class="text-sm font-semibold text-highlighted">
            Generated Epoch Timestamps
          </h3>
          <span class="font-mono text-xs text-toned">
            Parsed as {{ isUtcMode ? 'UTC' : timezone.name }}
          </span>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div class="rounded-lg border border-default bg-elevated/40 p-4">
            <div class="flex items-baseline justify-between">
              <span class="font-mono text-xs text-muted">Epoch Seconds (s)</span>
              <UButton
                variant="ghost"
                color="neutral"
                size="xs"
                icon="ph:copy-simple-bold"
                label="Copy"
                class="min-h-8.5 px-2 text-xs"
                @click="copyToClipboard(String(dateToEpochDetails.epochSeconds), 'Seconds')"
              />
            </div>
            <p class="mt-1 font-mono text-xl font-bold tracking-tight text-highlighted">
              {{ dateToEpochDetails.epochSeconds }}
            </p>
          </div>

          <div class="rounded-lg border border-default bg-elevated/40 p-4">
            <div class="flex items-baseline justify-between">
              <span class="font-mono text-xs text-muted">Epoch Milliseconds (ms)</span>
              <UButton
                variant="ghost"
                color="neutral"
                size="xs"
                icon="ph:copy-simple-bold"
                label="Copy"
                class="min-h-8.5 px-2 text-xs"
                @click="copyToClipboard(String(dateToEpochDetails.epochMilliseconds), 'Milliseconds')"
              />
            </div>
            <p class="mt-1 font-mono text-xl font-bold tracking-tight text-highlighted">
              {{ dateToEpochDetails.epochMilliseconds }}
            </p>
          </div>

          <div class="rounded-lg border border-default bg-elevated/40 p-4">
            <div class="flex items-baseline justify-between">
              <span class="font-mono text-xs text-muted">Epoch Microseconds (μs)</span>
              <UButton
                variant="ghost"
                color="neutral"
                size="xs"
                icon="ph:copy-simple-bold"
                label="Copy"
                class="min-h-8.5 px-2 text-xs"
                @click="copyToClipboard(dateToEpochDetails.epochMicroseconds, 'Microseconds')"
              />
            </div>
            <p class="mt-1 font-mono text-lg font-semibold tracking-tight text-highlighted">
              {{ dateToEpochDetails.epochMicroseconds }}
            </p>
          </div>

          <div class="rounded-lg border border-default bg-elevated/40 p-4">
            <div class="flex items-baseline justify-between">
              <span class="font-mono text-xs text-muted">ISO 8601 (UTC)</span>
              <UButton
                variant="ghost"
                color="neutral"
                size="xs"
                icon="ph:copy-simple-bold"
                label="Copy"
                class="min-h-8.5 px-2 text-xs"
                @click="copyToClipboard(dateToEpochDetails.isoUtc, 'ISO string')"
              />
            </div>
            <p class="mt-1 font-mono text-sm font-semibold tracking-tight text-highlighted">
              {{ dateToEpochDetails.isoUtc }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </ToolPage>
</template>
