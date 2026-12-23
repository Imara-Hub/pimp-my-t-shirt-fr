/**
 * Saves text the API made (a CSV) as a file on this computer. The text comes from the API as it
 * is; nothing is added or changed here.
 */
export function saveTextFile(file: {
  filename: string;
  contentType: string;
  content: string;
}): void {
  const blob = new Blob([file.content], { type: file.contentType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.filename;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before the link is freed.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
