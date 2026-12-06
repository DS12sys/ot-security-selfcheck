// Saves text to the user's computer as a file, using a temporary link.
// Nothing is sent anywhere: the file is made in the browser.

export function downloadFile(doc: Document, text: string, filename: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = doc.createElement('a');
  a.href = url;
  a.download = filename;
  a.className = 'visually-hidden';
  doc.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
