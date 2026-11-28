<script setup lang="ts">
// Single upload surface for every tool that accepts files: drag and drop, click to browse,
// and full keyboard support come from UFileUpload. The model is cleared after each pick so
// the same file can be chosen twice in a row, and the page stays the single source of truth
// for what was loaded via the `select` event.
const props = defineProps<{
  accept: string;
  label: string;
  description: string;
  busy?: boolean;
  busyLabel?: string;
}>();

const emit = defineEmits<{
  select: [file: File];
}>();

const toast = useToast();
const files = ref<File[]>([]);

watch(files, (list) => {
  if (list.length === 0) {
    return;
  }
  const [first] = list;
  if (first) {
    if (list.length > 1) {
      toast.add({
        title: 'Multiple files dropped. Using the first one.',
        color: 'warning',
        icon: 'ph:warning-circle-bold'
      });
    }
    emit('select', first);
  }
  files.value = [];
});
function onReject(rejected: File[]) {
  const name = rejected[0]?.name;
  toast.add({
    title: name ? `Unsupported file: ${name}` : 'Unsupported file type.',
    description: props.description,
    color: 'error',
    icon: 'ph:x-circle-bold'
  });
}
</script>

<template>
  <UFileUpload
    v-model="files"
    multiple
    :preview="false"
    :accept="accept"
    icon="ph:upload-simple-bold"
    :label="props.busy && props.busyLabel ? props.busyLabel : props.label"
    :description="props.description"
    class="mt-2 w-full"
    @reject="onReject"
  />
</template>
