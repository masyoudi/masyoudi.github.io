<script setup lang="ts">
import type { Ref } from 'vue';
import { applyReplace, findMatches, splitSegments } from '~/utils/tools/regex-tester';
import { copyToClipboard } from '~/utils/tools/clipboard';

interface Sample {
  label: string;
  pattern: string;
  flags: string;
  text: string;
}

const samples: Sample[] = [
  {
    label: 'Email addresses',
    pattern: '[\\w.+-]+@[\\w-]+\\.[\\w.]+',
    flags: 'gi',
    text: 'Contact ada@example.com or support@test.co.id for help.'
  },
  {
    label: 'ISO dates',
    pattern: '(\\d{4})-(\\d{2})-(\\d{2})',
    flags: 'g',
    text: 'From 2024-01-02 to 2025-12-31, plus a broken 2024-13-99.'
  },
  {
    label: 'URLs',
    pattern: 'https?://[^\\s/$.?#].[^\\s]*',
    flags: 'gi',
    text: 'See https://example.com/docs?a=1 and http://x.io for details.'
  },
  {
    label: 'IPv4 addresses',
    pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b',
    flags: 'g',
    text: 'Hosts 192.168.1.1 and 10.0.0.255 answered, 999.1.1.1 is fake.'
  },
  {
    label: 'Hex colors',
    pattern: '#[0-9a-fA-F]{6}\\b|#[0-9a-fA-F]{3}\\b',
    flags: 'g',
    // colors-allow: the hex strings below are sample text for the regex demo, not style values.
    text: 'Theme uses #ff0000, #abc, but not #12345 or red.' // colors-allow
  }
];

const pattern = ref('');
const flagG = ref(true);
const flagI = ref(false);
const flagM = ref(false);
const flagS = ref(false);
const flagU = ref(false);
const flagY = ref(false);
const mode = ref<'match' | 'replace'>('match');
const sampleLabel = ref('');
const text = ref('');
const replacement = ref('$1');
const notice = ref('');

const flags = computed(() => [
  flagG.value ? 'g' : '',
  flagI.value ? 'i' : '',
  flagM.value ? 'm' : '',
  flagS.value ? 's' : '',
  flagU.value ? 'u' : '',
  flagY.value ? 'y' : ''
].join(''));

const modeItems = [
  { label: 'Match', value: 'match' },
  { label: 'Replace', value: 'replace' }
];

const sampleItems = samples.map((s) => ({ label: s.label, value: s.label }));

const hasPattern = computed(() => pattern.value !== '');
const hasText = computed(() => text.value !== '');

const run = computed(() => {
  if (!hasPattern.value || !hasText.value) {
    return null;
  }
  try {
    return { ok: true as const, ...findMatches(pattern.value, flags.value, text.value) };
  }
  catch (err) {
    return { ok: false as const, message: err instanceof Error ? err.message : 'Invalid regular expression.' };
  }
});

const matches = computed(() => (run.value && run.value.ok ? run.value.matches : []));
const truncated = computed(() => (run.value && run.value.ok ? run.value.truncated : false));
const errorMessage = computed(() => (run.value && !run.value.ok ? run.value.message : ''));
const segments = computed(() => splitSegments(text.value, matches.value));

const replaceOutput = computed(() => {
  if (mode.value !== 'replace' || !hasPattern.value || !hasText.value) {
    return '';
  }
  try {
    return applyReplace(pattern.value, flags.value, text.value, replacement.value);
  }
  catch {
    return '';
  }
});

function loadSample(label: string) {
  const sample = samples.find((s) => s.label === label);
  if (!sample) {
    return;
  }
  pattern.value = sample.pattern;
  flagG.value = sample.flags.includes('g');
  flagI.value = sample.flags.includes('i');
  flagM.value = sample.flags.includes('m');
  flagS.value = sample.flags.includes('s');
  flagU.value = sample.flags.includes('u');
  flagY.value = sample.flags.includes('y');
  text.value = sample.text;
  sampleLabel.value = label;
  notice.value = `Sample loaded: ${label}.`;
}

function clearAll() {
  pattern.value = '';
  text.value = '';
  sampleLabel.value = '';
  notice.value = 'Cleared.';
}

async function copyText(value: string, label: string) {
  await copyToClipboard(value, label);
}

const flagDefs = [
  { key: 'g', title: 'Global: find all matches, not just the first' },
  { key: 'i', title: 'Case-insensitive matching' },
  { key: 'm', title: 'Multiline: ^ and $ match line starts and ends' },
  { key: 's', title: 'Dot-all: . also matches newlines' },
  { key: 'u', title: 'Unicode-aware matching' },
  { key: 'y', title: 'Sticky: match only at the current position' }
] as const;

const flagModels: Record<string, Ref<boolean>> = {
  g: flagG,
  i: flagI,
  m: flagM,
  s: flagS,
  u: flagU,
  y: flagY
};

const limits = [
  'JavaScript flavor only. PCRE or Python syntax such as \\A, (?P<name>), or atomic groups will fail here even when they work elsewhere.',
  'Only the first 100 matches are shown. Narrow the pattern or the text when results are cut.',
  'Nested quantifiers like (a+)+$ on long strings can freeze this tab. Test on short strings first.',
  'Without the g flag, matching stops at the first match. That is JavaScript behavior, not a tool bug.'
];

const faqItems = [
  {
    label: 'Is my text uploaded anywhere?',
    content: 'No. Matching runs in this page with JavaScript in your browser. Closing the tab removes your input.'
  },
  {
    label: 'Why is there only one match?',
    content: 'Without the g flag JavaScript stops after the first match. Turn g on to collect every match in the text.'
  },
  {
    label: 'Why does $1 do nothing?',
    content: 'Dollar references only work in Replace mode, where they insert capture groups into the replacement. Match mode lists groups instead of substituting them.'
  },
  {
    label: 'Why does my PCRE pattern fail here?',
    content: 'Browsers run JavaScript regex, a different flavor from PCRE or Python. Constructs like \\A, (?P<name>), (*UTF8), and atomic groups do not exist here.'
  },
  {
    label: 'What does empty match mean?',
    content: 'Patterns that can match nothing, like x*, report a zero-length match at a position. They are listed but not highlighted, since there is no text to paint.'
  }
];
</script>

<template>
  <ToolPage
    title="Regex Tester"
    intro="Test a JavaScript regular expression against sample text, inspect every match and group, or preview a replacement. Everything runs in your browser."
    :notice="notice"
    :limits="limits"
    :faq="faqItems"
  >
    <UCard
      variant="outline"
      class="mt-2"
    >
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <UFormField
          label="Pattern"
          class="sm:col-span-2"
        >
          <UInput
            v-model="pattern"
            placeholder="([a-z]+)@([a-z]+)"
            :spellcheck="false"
            class="w-full font-mono"
          />
        </UFormField>
        <UFormField label="Flags">
          <div class="flex h-10 flex-wrap items-center gap-x-4 gap-y-1">
            <UCheckbox
              v-for="flag in flagDefs"
              :key="flag.key"
              :model-value="(flagModels[flag.key] as Ref<boolean>).value"
              :label="flag.key"
              :title="flag.title"
              @update:model-value="(flagModels[flag.key] as Ref<boolean>).value = $event as boolean"
            />
          </div>
        </UFormField>
        <UFormField label="Mode">
          <USelect
            v-model="mode"
            :items="modeItems"
            class="w-full"
          />
        </UFormField>
        <UFormField
          label="Sample"
          class="sm:col-span-2"
        >
          <div class="flex flex-wrap gap-2">
            <USelect
              v-model="sampleLabel"
              :items="sampleItems"
              placeholder="Load a sample"
              class="min-w-48 flex-1"
              @update:model-value="loadSample"
            />
            <UButton
              variant="outline"
              color="neutral"
              icon="ph:x-bold"
              label="Clear"
              @click="clearAll"
            />
          </div>
        </UFormField>
      </div>
    </UCard>

    <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section aria-label="Test string">
        <UFormField label="Test string">
          <UTextarea
            id="regex-input"
            v-model="text"
            :rows="12"
            :spellcheck="false"
            placeholder="Paste text to test against"
            class="w-full font-mono"
          />
        </UFormField>
        <UAlert
          v-if="errorMessage"
          color="error"
          variant="soft"
          icon="ph:x-circle-bold"
          title="Invalid pattern"
          :description="errorMessage"
          class="mt-2 font-mono"
        />
      </section>

      <section :aria-label="mode === 'match' ? 'Matches' : 'Replacement output'">
        <div class="mb-1.5 flex h-6 items-center justify-between">
          <h2 class="text-sm font-medium text-toned">
            {{ mode === 'match' ? 'Matches' : 'Replacement output' }}
          </h2>
          <p
            v-if="mode === 'match' && run && run.ok"
            class="text-xs text-muted"
          >
            {{ matches.length }} {{ matches.length === 1 ? 'match' : 'matches' }}{{ truncated ? ', cut at 100' : '' }}
          </p>
        </div>
        <div
          v-if="!hasPattern || !hasText"
          class="flex min-h-72 items-center justify-center rounded-xl border border-dashed border-muted p-6 text-center text-sm text-muted"
        >
          <p>Enter a pattern and a test string to see results here.</p>
        </div>
        <div v-else-if="mode === 'match' && run && run.ok">
          <div
            class="max-h-72 min-h-36 overflow-auto rounded-xl border border-muted bg-elevated p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap wrap-break-word"
            aria-label="Highlighted test string"
          >
            <span
              v-for="(segment, i) in segments"
              :key="i"
              :class="segment.matched ? 'rounded-sm bg-secondary/15 text-highlighted' : 'text-default'"
            >{{ segment.text }}</span>
          </div>
          <p
            v-if="!flags.includes('g')"
            class="mt-2 text-xs text-muted"
          >
            Only the first match is shown. Turn on the g flag for all matches.
          </p>
          <ol class="mt-3 space-y-2">
            <li
              v-for="(m, i) in matches"
              :key="`${m.index}-${i}`"
              class="rounded-lg border border-muted p-3 font-mono text-sm"
            >
              <p class="text-default">
                <span class="text-muted">#{{ i + 1 }} at {{ m.index }}:</span>
                {{ m.text === '' ? '(empty match)' : `“${m.text}”` }}
              </p>
              <ul
                v-if="m.groups.length > 0"
                class="mt-1.5 space-y-0.5 text-muted"
              >
                <li
                  v-for="(group, gi) in m.groups"
                  :key="gi"
                >
                  Group {{ gi + 1 }}: {{ group === undefined ? '(did not participate)' : `“${group}”` }}
                </li>
              </ul>
            </li>
          </ol>
          <p
            v-if="matches.length === 0"
            class="mt-3 text-sm text-muted"
          >
            No matches in this text.
          </p>
        </div>
        <div v-else-if="mode === 'replace'">
          <UFormField label="Replacement ($1 inserts group 1)">
            <UInput
              v-model="replacement"
              :spellcheck="false"
              class="w-full font-mono"
            />
          </UFormField>
          <pre
            v-if="replaceOutput !== ''"
            class="mt-3 max-h-72 min-h-36 overflow-auto rounded-xl border border-muted bg-elevated p-4 font-mono text-sm leading-relaxed text-default whitespace-pre-wrap wrap-break-word"
          ><code>{{ replaceOutput }}</code></pre>
          <div class="mt-3">
            <UButton
              color="primary"
              icon="ph:copy-simple-bold"
              label="Copy result"
              :disabled="replaceOutput === ''"
              @click="copyText(replaceOutput, 'Result')"
            />
          </div>
        </div>
      </section>
    </div>
  </ToolPage>
</template>
