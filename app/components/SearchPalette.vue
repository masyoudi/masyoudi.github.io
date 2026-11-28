<script setup lang="ts">
import type { CommandPaletteGroup } from '@nuxt/ui';
import { toolGroups, toolsInGroup } from '~/utils/tools/tools';

const open = ref(false);
const searchTerm = ref('');
const colorMode = useColorMode();
const route = useRoute();

function closePalette() {
  open.value = false;
  searchTerm.value = '';
}

function toggleTheme() {
  colorMode.preference = colorMode.value === 'dark' ? 'light' : 'dark';
}

const groups = computed<CommandPaletteGroup[]>(() => [
  ...toolGroups.map((group) => ({
    id: group.id,
    label: group.name,
    items: toolsInGroup(group.id).map((tool) => ({
      label: tool.name,
      suffix: tool.tagline,
      to: `/tools/${tool.slug}`
    }))
  })),
  {
    id: 'actions',
    label: 'Actions',
    items: [
      {
        label: 'Toggle theme',
        suffix: colorMode.value === 'dark' ? 'Switch to light mode' : 'Switch to dark mode',
        onSelect: (e: Event) => {
          e.preventDefault();
          toggleTheme();
          closePalette();
        }
      },
      {
        label: 'Go to Home',
        suffix: 'Back to the start page',
        to: '/'
      },
      {
        label: 'Browse all tools',
        suffix: 'See every tool by group',
        to: '/tools'
      }
    ]
  }
]);

defineShortcuts({
  meta_k: () => {
    open.value = true;
  }
});

watch(() => route.path, () => {
  closePalette();
});
</script>

<template>
  <div class="flex items-center gap-2">
    <UButton
      color="neutral"
      variant="subtle"
      icon="solar:magnifier-line-duotone"
      aria-label="Search tools and actions"
      class="px-1.5 sm:px-2"
      size="md"
      @click="open = true"
    >
      <span class="hidden sm:inline">Search...</span>
      <template #trailing>
        <span class="hidden sm:inline-flex items-center gap-0.5">
          <UKbd value="meta" />
          <UKbd value="k" />
        </span>
      </template>
    </UButton>

    <UModal v-model:open="open">
      <template #content>
        <UCommandPalette
          v-model:search-term="searchTerm"
          close
          placeholder="Search tools and actions..."
          :groups="groups"
          class="h-80"
          @update:model-value="closePalette"
          @update:open="open = $event"
        />
      </template>
    </UModal>
  </div>
</template>
