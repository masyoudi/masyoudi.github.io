<script setup lang="ts">
import {
  generateRandomStrings,
  generateDummyText,
  calculateTextStats,
  type StringEnclosure,
  type TextMode,
  type TextType,
  type HtmlWrapper
} from '~/utils/tools/random-text';
import { copyToClipboard } from '~/utils/clipboard';
import { downloadTextFile } from '~/utils/tools/download';

const activeTab = ref<'strings' | 'dummy'>('strings');

// --- TAB 1: RANDOM STRINGS & TOKENS ---
const strLength = ref<number>(16);
const strCount = ref<number>(5);
const useUppercase = ref<boolean>(true);
const useLowercase = ref<boolean>(true);
const useNumbers = ref<boolean>(true);
const useSymbols = ref<boolean>(false);
const excludeAmbiguous = ref<boolean>(false);
const useCustomCharset = ref<boolean>(false);
const customCharset = ref<string>('ABCDEF0123456789');
const strEnclosure = ref<StringEnclosure>('none');
const generatedStrings = ref<string[]>([]);

const enclosureOptions = [
  { label: 'None', value: 'none' as StringEnclosure },
  { label: '"..." Double quotes', value: 'quotes' as StringEnclosure },
  { label: '\'...\' Single quotes', value: 'single' as StringEnclosure },
  { label: '[...] Brackets', value: 'brackets' as StringEnclosure },
  { label: '{...} Braces', value: 'braces' as StringEnclosure }
];

const stringLengthPresets = [8, 16, 24, 32, 64, 128];
const stringCountPresets = [1, 5, 10, 25, 50];

function regenerateStrings() {
  generatedStrings.value = generateRandomStrings({
    length: strLength.value,
    count: strCount.value,
    uppercase: useUppercase.value,
    lowercase: useLowercase.value,
    numbers: useNumbers.value,
    symbols: useSymbols.value,
    excludeAmbiguous: excludeAmbiguous.value,
    customCharset: useCustomCharset.value ? customCharset.value : undefined,
    enclosure: strEnclosure.value
  });
}

const stringStats = computed(() => calculateTextStats(generatedStrings.value));

async function copyAllStrings() {
  if (generatedStrings.value.length === 0) {
    return;
  }
  await copyToClipboard(
    generatedStrings.value.join('\n'),
    `${generatedStrings.value.length} strings`
  );
}

function downloadStrings() {
  if (generatedStrings.value.length === 0) {
    return;
  }
  downloadTextFile(`random-strings-${strLength.value}chars.txt`, generatedStrings.value.join('\n'));
}

// --- TAB 2: DUMMY TEXT & WORDS ---
const textMode = ref<TextMode>('paragraphs');
const textCount = ref<number>(3);
const lengthPerItem = ref<number>(4);
const textType = ref<TextType>('lorem');
const startWithLorem = ref<boolean>(true);
const htmlWrapper = ref<HtmlWrapper>('none');
const generatedTexts = ref<string[]>([]);

const textModeOptions = [
  { label: 'Paragraphs', value: 'paragraphs' as TextMode },
  { label: 'Sentences', value: 'sentences' as TextMode },
  { label: 'Words', value: 'words' as TextMode },
  { label: 'Exact Characters', value: 'characters' as TextMode }
];

const textTypeOptions = [
  { label: 'Lorem Ipsum (Latin)', value: 'lorem' as TextType },
  { label: 'Natural English Words', value: 'english' as TextType }
];

const htmlWrapperOptions = [
  { label: 'Plain Text', value: 'none' as HtmlWrapper },
  { label: '<p> Paragraphs', value: 'p' as HtmlWrapper },
  { label: '<li> List Items', value: 'li' as HtmlWrapper }
];

const lengthLabel = computed(() => {
  if (textMode.value === 'paragraphs') {
    return 'Sentences per paragraph';
  }
  if (textMode.value === 'sentences') {
    return 'Words per sentence';
  }
  if (textMode.value === 'words') {
    return 'Words per item';
  }
  return 'Total characters';
});

const countLabel = computed(() => {
  if (textMode.value === 'paragraphs') {
    return 'Number of paragraphs';
  }
  if (textMode.value === 'sentences') {
    return 'Number of sentences';
  }
  if (textMode.value === 'words') {
    return 'Number of items';
  }
  return 'Number of blocks';
});

watch(textMode, (newMode) => {
  if (newMode === 'paragraphs') {
    lengthPerItem.value = 4;
  }
  else if (newMode === 'sentences') {
    lengthPerItem.value = 10;
  }
  else if (newMode === 'words') {
    lengthPerItem.value = 15;
  }
  else {
    lengthPerItem.value = 250;
  }
  regenerateTexts();
});

function regenerateTexts() {
  generatedTexts.value = generateDummyText({
    mode: textMode.value,
    count: textCount.value,
    lengthPerItem: lengthPerItem.value,
    type: textType.value,
    startWithLorem: startWithLorem.value,
    htmlWrapper: htmlWrapper.value
  });
}

const textStats = computed(() => calculateTextStats(generatedTexts.value));

async function copyAllTexts() {
  if (generatedTexts.value.length === 0) {
    return;
  }
  await copyToClipboard(
    generatedTexts.value.join('\n\n'),
    `${generatedTexts.value.length} items`
  );
}

function downloadTexts() {
  if (generatedTexts.value.length === 0) {
    return;
  }
  const ext = htmlWrapper.value !== 'none' ? 'html' : 'txt';
  const content = ext === 'html'
    ? generatedTexts.value.join('\n')
    : generatedTexts.value.join('\n\n');
  downloadTextFile(`random-${textMode.value}.${ext}`, content);
}

// Watchers and lifecycle
watch(
  [
    strLength,
    strCount,
    useUppercase,
    useLowercase,
    useNumbers,
    useSymbols,
    excludeAmbiguous,
    useCustomCharset,
    customCharset,
    strEnclosure
  ],
  () => {
    regenerateStrings();
  }
);

watch(
  [
    textCount,
    lengthPerItem,
    textType,
    startWithLorem,
    htmlWrapper
  ],
  () => {
    regenerateTexts();
  }
);

onMounted(() => {
  regenerateStrings();
  regenerateTexts();
});

const limits = [
  'Random strings are generated using the Web Crypto API (crypto.getRandomValues) with uniform rejection sampling to eliminate modulo bias.',
  'Maximum batch generation is 500 items at a time and up to 1,024 characters per string to ensure instant browser performance.',
  'All random generation operates completely in your local browser. Nothing is ever transmitted to a server.'
];

const faqItems = [
  {
    label: 'How does cryptographically secure string generation work?',
    content: 'Standard Math.random() is pseudo-random and predictable, making it insecure for tokens, passwords, or secret keys. This tool uses window.crypto.getRandomValues, which pulls true entropy from the underlying operating system. Rejection sampling ensures that every possible character in the selected set has an exact, uniform probability of being chosen.'
  },
  {
    label: 'What is modulo bias and how is it prevented?',
    content: 'When mapping a 32-bit random integer (0 to 4,294,967,295) to a character set length using the modulo operator (%), numbers that do not divide evenly will slightly favor characters at the start of the alphabet. This tool rejects integers that fall in the uneven remainder before taking the remainder, eliminating modulo bias completely.'
  },
  {
    label: 'Can I generate dummy text in natural English instead of Latin?',
    content: 'Yes. In the "Random Dummy Text" tab, switch the Dictionary option to "Natural English Words" to generate sentences and paragraphs constructed from common English vocabulary.'
  },
  {
    label: 'Can I wrap generated text in HTML tags?',
    content: 'Yes. You can select HTML wrappers such as <p> tags for paragraphs or <li> tags for list items, ready to copy directly into your HTML, Markdown, or CMS.'
  }
];
</script>

<template>
  <ToolPage
    title="Random Text and String Generator"
    intro="Generate cryptographically secure random alphanumeric strings, tokens, passwords, and customizable mock text or Lorem Ipsum paragraphs with exact length and count controls. Everything runs in your browser."
    :limits="limits"
    :faq="faqItems"
  >
    <!-- Workflow Tabs -->
    <div class="mb-6 flex flex-wrap gap-2 border-b border-default pb-3">
      <UButton
        :variant="activeTab === 'strings' ? 'solid' : 'outline'"
        :color="activeTab === 'strings' ? 'primary' : 'neutral'"
        size="md"
        icon="ph:hash-bold"
        label="Random Strings & Tokens"
        class="min-h-8.5 px-3.5"
        @click="activeTab = 'strings'"
      />
      <UButton
        :variant="activeTab === 'dummy' ? 'solid' : 'outline'"
        :color="activeTab === 'dummy' ? 'primary' : 'neutral'"
        size="md"
        icon="ph:article-bold"
        label="Random Dummy Text & Words"
        class="min-h-8.5 px-3.5"
        @click="activeTab = 'dummy'"
      />
    </div>

    <!-- TAB 1: RANDOM STRINGS & TOKENS -->
    <div v-if="activeTab === 'strings'">
      <div class="glass-soft rounded-xl border border-default p-4 sm:p-5">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-default pb-3">
          <h2 class="text-sm font-semibold text-highlighted">
            String Generation Parameters
          </h2>
          <div class="flex flex-wrap items-center gap-1.5">
            <UButton
              color="primary"
              size="sm"
              icon="ph:arrow-counter-clockwise-bold"
              label="Regenerate"
              class="min-h-8.5 px-3"
              @click="regenerateStrings"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:copy-simple-bold"
              label="Copy all"
              class="min-h-8.5 px-3"
              @click="copyAllStrings"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:download-simple-bold"
              label="Download .txt"
              class="min-h-8.5 px-3"
              @click="downloadStrings"
            />
          </div>
        </div>

        <!-- Length & Count Controls -->
        <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
          <!-- String Length -->
          <div>
            <div class="mb-1.5 flex items-center justify-between">
              <label
                for="string-length-input"
                class="text-xs font-medium text-toned"
              >
                Length per string (characters)
              </label>
              <span class="font-mono text-xs font-semibold text-highlighted">
                {{ strLength }} chars
              </span>
            </div>
            <div class="flex items-center gap-2">
              <UInput
                id="string-length-input"
                v-model.number="strLength"
                type="number"
                min="1"
                max="1024"
                class="w-24 font-mono text-sm"
              />
              <div class="flex flex-wrap gap-1">
                <UButton
                  v-for="preset in stringLengthPresets"
                  :key="preset"
                  variant="outline"
                  :color="strLength === preset ? 'primary' : 'neutral'"
                  size="xs"
                  :label="String(preset)"
                  class="min-h-8.5 px-2 font-mono text-xs"
                  @click="strLength = preset"
                />
              </div>
            </div>
          </div>

          <!-- Quantity Count -->
          <div>
            <div class="mb-1.5 flex items-center justify-between">
              <label
                for="string-count-input"
                class="text-xs font-medium text-toned"
              >
                Quantity (n results)
              </label>
              <span class="font-mono text-xs font-semibold text-highlighted">
                {{ strCount }} strings
              </span>
            </div>
            <div class="flex items-center gap-2">
              <UInput
                id="string-count-input"
                v-model.number="strCount"
                type="number"
                min="1"
                max="500"
                class="w-24 font-mono text-sm"
              />
              <div class="flex flex-wrap gap-1">
                <UButton
                  v-for="preset in stringCountPresets"
                  :key="preset"
                  variant="outline"
                  :color="strCount === preset ? 'primary' : 'neutral'"
                  size="xs"
                  :label="String(preset)"
                  class="min-h-8.5 px-2 font-mono text-xs"
                  @click="strCount = preset"
                />
              </div>
            </div>
          </div>
        </div>

        <!-- Character Set Options -->
        <div class="mt-5 border-t border-default pt-4">
          <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span class="text-xs font-medium text-muted">Character Sets & Formatting</span>
            <UCheckbox
              v-model="useCustomCharset"
              label="Use custom characters"
            />
          </div>

          <!-- Custom Charset Input if enabled -->
          <div
            v-if="useCustomCharset"
            class="mb-3"
          >
            <UFormField label="Custom Character Set">
              <UInput
                v-model="customCharset"
                placeholder="Enter allowed characters e.g. ABCDEF0123456789"
                class="w-full font-mono text-sm"
              />
            </UFormField>
          </div>

          <!-- Standard Checkboxes -->
          <div
            v-else
            class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
          >
            <UCheckbox
              v-model="useUppercase"
              label="Uppercase (A-Z)"
            />
            <UCheckbox
              v-model="useLowercase"
              label="Lowercase (a-z)"
            />
            <UCheckbox
              v-model="useNumbers"
              label="Numbers (0-9)"
            />
            <UCheckbox
              v-model="useSymbols"
              label="Symbols (!@#$)"
            />
            <UCheckbox
              v-model="excludeAmbiguous"
              label="Exclude ambiguous"
            />
          </div>

          <!-- Output Enclosure -->
          <div class="mt-4 flex flex-wrap items-center gap-3">
            <span class="text-xs text-toned">Enclosure:</span>
            <div class="w-48">
              <USelect
                v-model="strEnclosure"
                :items="enclosureOptions"
                class="w-full font-mono text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- Quick Metrics Bar -->
      <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div class="rounded-lg border border-default bg-elevated/40 p-2.5 text-center">
          <span class="font-mono text-2xs text-muted">Total Strings</span>
          <p class="font-mono text-sm font-semibold text-highlighted">
            {{ generatedStrings.length }}
          </p>
        </div>
        <div class="rounded-lg border border-default bg-elevated/40 p-2.5 text-center">
          <span class="font-mono text-2xs text-muted">Chars / String</span>
          <p class="font-mono text-sm font-semibold text-highlighted">
            {{ strLength }}
          </p>
        </div>
        <div class="rounded-lg border border-default bg-elevated/40 p-2.5 text-center">
          <span class="font-mono text-2xs text-muted">Total Characters</span>
          <p class="font-mono text-sm font-semibold text-highlighted">
            {{ stringStats.charactersWithSpaces }}
          </p>
        </div>
        <div class="rounded-lg border border-default bg-elevated/40 p-2.5 text-center">
          <span class="font-mono text-2xs text-muted">Estimated Size</span>
          <p class="font-mono text-sm font-semibold text-highlighted">
            {{ stringStats.estimatedBytes }} B
          </p>
        </div>
      </div>

      <!-- Generated Results List -->
      <section
        aria-label="Generated Random Strings"
        class="glass-soft mt-6 rounded-xl border border-default p-4 sm:p-5"
      >
        <div class="mb-3 flex items-baseline justify-between border-b border-default pb-2.5">
          <span class="font-mono text-xs font-medium text-muted">
            Generated {{ generatedStrings.length }} {{ generatedStrings.length === 1 ? 'String' : 'Strings' }}
          </span>
          <span class="font-mono text-2xs text-toned">
            Web Crypto API
          </span>
        </div>

        <div
          v-if="generatedStrings.length > 0"
          class="space-y-2 font-mono text-sm"
        >
          <div
            v-for="(strItem, idx) in generatedStrings"
            :key="idx"
            class="group flex items-center justify-between gap-3 rounded-lg border border-default bg-elevated/40 px-3.5 py-2 transition-colors hover:bg-elevated/70"
          >
            <span class="break-all font-mono text-sm tracking-tight text-highlighted">
              {{ strItem }}
            </span>
            <UButton
              variant="ghost"
              color="neutral"
              size="xs"
              icon="ph:copy-simple-bold"
              aria-label="Copy this string"
              class="min-h-8.5 shrink-0 px-2 text-xs opacity-80 group-hover:opacity-100"
              @click="copyToClipboard(strItem, 'String')"
            />
          </div>
        </div>
        <div
          v-else
          class="flex min-h-24 items-center justify-center text-sm text-muted"
        >
          No characters selected in the set. Please select at least one character set above.
        </div>
      </section>
    </div>

    <!-- TAB 2: DUMMY TEXT & WORDS -->
    <div v-else-if="activeTab === 'dummy'">
      <div class="glass-soft rounded-xl border border-default p-4 sm:p-5">
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-default pb-3">
          <h2 class="text-sm font-semibold text-highlighted">
            Dummy Text Parameters
          </h2>
          <div class="flex flex-wrap items-center gap-1.5">
            <UButton
              color="primary"
              size="sm"
              icon="ph:arrow-counter-clockwise-bold"
              label="Regenerate"
              class="min-h-8.5 px-3"
              @click="regenerateTexts"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:copy-simple-bold"
              label="Copy all"
              class="min-h-8.5 px-3"
              @click="copyAllTexts"
            />
            <UButton
              variant="outline"
              color="neutral"
              size="sm"
              icon="ph:download-simple-bold"
              label="Download"
              class="min-h-8.5 px-3"
              @click="downloadTexts"
            />
          </div>
        </div>

        <!-- Mode, Dictionary, and Wrapper -->
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <UFormField label="Generation Unit">
            <USelect
              v-model="textMode"
              :items="textModeOptions"
              class="w-full font-mono text-xs"
            />
          </UFormField>

          <UFormField label="Dictionary">
            <USelect
              v-model="textType"
              :items="textTypeOptions"
              class="w-full font-mono text-xs"
            />
          </UFormField>

          <UFormField label="HTML Tag Wrapping">
            <USelect
              v-model="htmlWrapper"
              :items="htmlWrapperOptions"
              class="w-full font-mono text-xs"
            />
          </UFormField>
        </div>

        <!-- Length & Quantity Controls -->
        <div class="mt-4 grid grid-cols-1 gap-4 border-t border-default pt-4 sm:grid-cols-2">
          <!-- Quantity n -->
          <div>
            <div class="mb-1.5 flex items-center justify-between">
              <label
                for="dummy-count-input"
                class="text-xs font-medium text-toned"
              >
                {{ countLabel }} (n)
              </label>
              <span class="font-mono text-xs font-semibold text-highlighted">
                {{ textCount }}
              </span>
            </div>
            <UInput
              id="dummy-count-input"
              v-model.number="textCount"
              type="number"
              min="1"
              max="200"
              class="w-full font-mono text-sm"
            />
          </div>

          <!-- Length per item -->
          <div>
            <div class="mb-1.5 flex items-center justify-between">
              <label
                for="dummy-length-input"
                class="text-xs font-medium text-toned"
              >
                {{ lengthLabel }}
              </label>
              <span class="font-mono text-xs font-semibold text-highlighted">
                {{ lengthPerItem }}
              </span>
            </div>
            <UInput
              id="dummy-length-input"
              v-model.number="lengthPerItem"
              type="number"
              min="1"
              max="5000"
              class="w-full font-mono text-sm"
            />
          </div>
        </div>

        <!-- Additional Options -->
        <div class="mt-4 flex flex-wrap items-center gap-4 border-t border-default pt-3">
          <UCheckbox
            v-model="startWithLorem"
            label="Start with 'Lorem ipsum dolor sit amet...'"
          />
        </div>
      </div>

      <!-- Quick Metrics Bar -->
      <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div class="rounded-lg border border-default bg-elevated/40 p-2.5 text-center">
          <span class="font-mono text-2xs text-muted">Words</span>
          <p class="font-mono text-sm font-semibold text-highlighted">
            {{ textStats.words }}
          </p>
        </div>
        <div class="rounded-lg border border-default bg-elevated/40 p-2.5 text-center">
          <span class="font-mono text-2xs text-muted">Characters</span>
          <p class="font-mono text-sm font-semibold text-highlighted">
            {{ textStats.charactersWithSpaces }}
          </p>
        </div>
        <div class="rounded-lg border border-default bg-elevated/40 p-2.5 text-center">
          <span class="font-mono text-2xs text-muted">Items Generated</span>
          <p class="font-mono text-sm font-semibold text-highlighted">
            {{ textStats.lines }}
          </p>
        </div>
        <div class="rounded-lg border border-default bg-elevated/40 p-2.5 text-center">
          <span class="font-mono text-2xs text-muted">Estimated Size</span>
          <p class="font-mono text-sm font-semibold text-highlighted">
            {{ textStats.estimatedBytes }} B
          </p>
        </div>
      </div>

      <!-- Generated Results Box -->
      <section
        aria-label="Generated Dummy Text"
        class="glass-soft mt-6 rounded-xl border border-default p-4 sm:p-5"
      >
        <div class="mb-3 flex items-baseline justify-between border-b border-default pb-2.5">
          <span class="font-mono text-xs font-medium text-muted">
            Preview Results ({{ generatedTexts.length }} {{ textMode }})
          </span>
          <span class="font-mono text-2xs text-toned">
            {{ textType === 'lorem' ? 'Latin Dictionary' : 'English Dictionary' }}
          </span>
        </div>

        <div class="space-y-3 font-sans text-sm leading-relaxed text-default">
          <div
            v-for="(block, idx) in generatedTexts"
            :key="idx"
            class="group relative rounded-lg border border-default bg-elevated/40 p-3.5 transition-colors hover:bg-elevated/60"
          >
            <div class="pr-10 font-mono text-sm text-highlighted">
              {{ block }}
            </div>
            <UButton
              variant="ghost"
              color="neutral"
              size="xs"
              icon="ph:copy-simple-bold"
              aria-label="Copy this block"
              class="min-h-8.5 absolute top-2 right-2 px-2 text-xs opacity-70 group-hover:opacity-100"
              @click="copyToClipboard(block, 'Text block')"
            />
          </div>
        </div>
      </section>
    </div>
  </ToolPage>
</template>
