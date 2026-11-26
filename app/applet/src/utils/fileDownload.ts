/**
 * Triggers a direct browser download for files served by the app,
 * using fetch + Blob URL to completely avoid navigation issues in embedded iframes
 * and preview sandboxes.
 */
export const triggerBrowserDownload = async (
  url: string,
  filename: string,
  fallbackUrls: string[] = []
): Promise<boolean> => {
  const candidateUrls = [url, ...fallbackUrls];
  
  for (const candidate of candidateUrls) {
    try {
      // Ensure absolute URL resolution relative to current origin if relative path
      const targetUrl = candidate.startsWith('http') 
        ? candidate 
        : `${window.location.origin}${candidate.startsWith('/') ? candidate : `/${candidate}`}`;
      
      const res = await fetch(targetUrl, { cache: 'no-cache' });
      if (!res.ok) {
        continue;
      }
      
      const blob = await res.blob();
      if (!blob || blob.size === 0) {
        continue;
      }

      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      
      setTimeout(() => {
        try {
          document.body.removeChild(a);
          window.URL.revokeObjectURL(blobUrl);
        } catch {
          // ignore
        }
      }, 2000);
      
      return true;
    } catch (err) {
      console.warn(`[Download] Error downloading from ${candidate}:`, err);
    }
  }

  // Never navigate the window to an invalid relative URL!
  console.error(`[Download] Could not download file ${filename} from candidates:`, candidateUrls);
  return false;
};
