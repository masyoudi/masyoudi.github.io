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

export async function readFromClipboard(): Promise<string | null> {
  const toast = useToast();
  try {
    const text = await navigator.clipboard.readText();
    if (text.trim() === '') {
      toast.add({
        title: 'Clipboard is empty.',
        color: 'warning',
        icon: 'ph:warning-circle-bold'
      });
      return null;
    }
    toast.add({
      title: 'Pasted from clipboard.',
      color: 'success',
      icon: 'ph:check-circle-bold'
    });
    return text;
  }
  catch {
    toast.add({
      title: 'Clipboard access was denied.',
      description: 'Paste with Ctrl+V instead.',
      color: 'error',
      icon: 'ph:x-circle-bold'
    });
    return null;
  }
}
