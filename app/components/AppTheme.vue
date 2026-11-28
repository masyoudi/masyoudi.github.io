<script setup lang="ts">
import { getColors } from 'theme-colors';
import chroma from 'chroma-js';
import { primaryChoices } from '#shared/utils/palette';

const cookieTheme = useCookie('__themecolor');
const colorMode = useColorMode();

const isDark = computed({
  get() {
    return colorMode.value === 'dark';
  },
  set(_isDark) {
    colorMode.preference = _isDark ? 'dark' : 'light';
  }
});

async function onChangeColor(value: string) {
  document.documentElement.style.setProperty(`--color-primary`, `${chroma(value).css('oklch')}`);
  Object.entries(getColors(value)).forEach(([key, color]) => {
    document.documentElement.style.setProperty(`--color-primary-${key}`, `${chroma(color).css('oklch')}`);
  });

  cookieTheme.value = value;
}
</script>

<template>
  <UPopover :content="{ align: 'end' }">
    <UButton
      icon="solar:palette-bold-duotone"
      color="primary"
      variant="subtle"
      size="md"
      aria-label="Appearance settings"
    />

    <template #content>
      <div class="w-68 p-3.5">
        <div class="text-sm font-bold mb-2">
          Primary Color
        </div>
        <div class="w-full grid grid-cols-3 gap-2 mb-3.5">
          <div
            v-for="item in primaryChoices"
            :key="item.value"
            class="relative"
          >
            <UButton
              size="xs"
              block
              class="justify-start"
              :color="item.value === cookieTheme ? 'primary' : 'neutral'"
              :variant="item.value === cookieTheme ? 'subtle' : 'outline'"
              :ui="{
                leadingIcon: 'size-2'
              }"
              @click="onChangeColor(item.value)"
            >
              <template #leading>
                <span
                  class="size-2 rounded-full"
                  :style="`background-color: ${chroma(item.value).css('oklch')}`"
                />
              </template>

              <template #default>
                <span>
                  {{ item.label }}
                </span>
              </template>
            </UButton>
          </div>
        </div>

        <div class="h-px bg-border mb-3.5" />

        <div class="text-sm font-bold mb-2">
          Color Mode
        </div>

        <div class="flex gap-2">
          <UButton
            icon="solar:sun-bold-duotone"
            size="xs"
            class="justify-start"
            color="neutral"
            :variant="!isDark ? 'subtle' : 'outline'"
            @click="isDark = false"
          >
            Light
          </UButton>

          <UButton
            icon="solar:moon-bold-duotone"
            size="xs"
            class="justify-start"
            color="neutral"
            :variant="isDark ? 'subtle' : 'outline'"
            @click="isDark = true"
          >
            Dark
          </UButton>
        </div>
      </div>
    </template>
  </UPopover>
</template>
