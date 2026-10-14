export function downloadTextFile(filename: string, content: string, mime: string = 'text/plain;charset=utf-8'): void {
  downloadBlobFile(filename, new Blob([content], { type: mime }));
}

export function downloadBlobFile(filename: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
