/**
 * Opens a protected file in a new tab. The tab is opened synchronously on the
 * click (before the download) so popup blockers allow it; if it is blocked
 * anyway, the file is downloaded instead.
 */
export async function openBlobInNewTab(load: () => Promise<Blob>, fileName: string) {
  const tab = window.open("", "_blank");

  try {
    const blob = await load();
    const url = URL.createObjectURL(blob);

    if (tab) {
      tab.location.href = url;
    } else {
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
    }

    // Give the new tab time to read the blob before it is released.
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}
