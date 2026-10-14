export async function copyToClipboard(value: string, label: string): Promise<void> {
  const toast = useToast();
  if (value === '') {
    return;
  }
  try {
    await navigator.clipboard.writeText(value);
    toast.add({ title: `${label} copied to clipboard.`, color: 'success', icon: 'ph:check-circle-bold' });
  }
  catch {
    toast.add({
      title: 'Copy was denied.',
      description: 'Select the text and copy manually.',
      color: 'error',
      icon: 'ph:x-circle-bold'
    });
  }
}
