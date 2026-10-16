<script setup lang="ts">
interface Props {
  error: Record<string, any>;
}

const props = defineProps<Props>();

const statusCode = computed(() => Number(props.error?.statusCode) || 500);

const heading = computed(() => {
  if (statusCode.value === 404) {
    return 'Page not found';
  }
  return 'Something went wrong';
});

const description = computed(() => {
  if (typeof props.error?.message === 'string' && props.error.message.trim() !== '') {
    return props.error.message;
  }
  if (statusCode.value === 404) {
    return 'The page or tool you requested does not exist or may have moved to another address.';
  }
  return 'An unexpected error occurred while rendering this page.';
});

useHead({
  title: () => `${statusCode.value} ${heading.value}`
});

function goToHome() {
  clearError({ redirect: '/' });
}

function goToTools() {
  clearError({ redirect: '/tools' });
}
</script>

<template>
  <NuxtErrorBoundary>
    <UApp
      :toaster="{
        position: 'top-right',
        expand: true
      }"
      :tooltip="{
        delayDuration: 150,
        skipDelayDuration: 100
      }"
    >
      <NuxtLayout name="default">
        <section
          aria-labelledby="error-heading"
          class="mx-auto max-w-2xl py-12 sm:py-16"
        >
          <div class="rounded-xl border border-default bg-elevated/40 p-6 sm:p-8">
            <span class="inline-flex items-center rounded border border-accented bg-accented px-2.5 py-1 font-mono text-xs font-semibold tracking-wider text-toned uppercase">
              HTTP {{ statusCode }}
            </span>

            <h1
              id="error-heading"
              class="mt-4 text-balance text-3xl font-semibold tracking-tight text-highlighted sm:text-4xl"
            >
              {{ heading }}
            </h1>

            <p class="mt-3 font-mono text-sm leading-relaxed text-pretty text-toned">
              {{ description }}
            </p>

            <div class="mt-8 flex flex-wrap items-center gap-3">
              <UButton
                color="primary"
                icon="ph:house-bold"
                label="Back to home"
                class="min-h-8.5 px-4"
                @click="goToHome"
              />
              <UButton
                variant="outline"
                color="neutral"
                icon="ph:squares-four-bold"
                label="Browse all tools"
                class="min-h-8.5 px-4"
                @click="goToTools"
              />
            </div>
          </div>
        </section>
      </NuxtLayout>
      <NuxtRouteAnnouncer />
    </UApp>
  </NuxtErrorBoundary>
</template>
