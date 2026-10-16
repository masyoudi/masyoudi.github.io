export function downloadTextFile(filename: string, content: string, mime: string = 'text/plain;charset=utf-8'): void {
  downloadBlobFile(filename, new Blob([content], { type: mime }));
}

export function downloadBlobFile(filename: string, blob: Blob): void {
  const toast = useToast();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  toast.add({
    title: `Downloaded ${filename}.`,
    color: 'success',
    icon: 'ph:check-circle-bold'
  });
}

export function readUploadedTextFile(event: Event, onLoaded: (content: string) => void): void {
  const inputEl = event.target as HTMLInputElement;
  const files = inputEl.files;
  if (!files || files.length === 0) {
    return;
  }
  const toast = useToast();
  const file = files[0] as File;
  const reader = new FileReader();
  reader.onload = () => {
    onLoaded(typeof reader.result === 'string' ? reader.result : '');
    toast.add({
      title: `Loaded ${file.name}.`,
      color: 'success',
      icon: 'ph:check-circle-bold'
    });
  };
  reader.onerror = () => {
    toast.add({
      title: `Could not read ${file.name}.`,
      color: 'error',
      icon: 'ph:x-circle-bold'
    });
  };
  reader.readAsText(file);
  inputEl.value = '';
}
