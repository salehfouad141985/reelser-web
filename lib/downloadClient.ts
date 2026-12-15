export async function saveMedia(
  url: string,
  filename: string,
  onProgress?: (percent: number | null) => void
) {
  if (!url.startsWith("/api/download?ticket=")) throw new Error("Media is unavailable");
  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(65000), cache: "no-store" });
  } catch {
    throw new Error("Download failed. Try again.");
  }
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(typeof body?.error === "string" && body.error ? body.error : "Download failed. Try again.");
  }

  let blob: Blob;
  if (onProgress && response.body && typeof response.body.getReader === "function" && response.headers) {
    const contentLengthHeader = response.headers.get("content-length");
    const totalBytes = contentLengthHeader ? Number(contentLengthHeader) : 0;
    const hasTotal = Number.isFinite(totalBytes) && totalBytes > 0;
    const contentType = response.headers.get("content-type") || "";
    const reader = response.body.getReader();
    const chunks: BlobPart[] = [];
    let loaded = 0;
    onProgress(hasTotal ? 0 : null);
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value && value.byteLength > 0) {
          chunks.push(value);
          loaded += value.byteLength;
          if (hasTotal) {
            onProgress(Math.min(99, Math.round((loaded / totalBytes) * 100)));
          }
        }
      }
      blob = new Blob(chunks, { type: contentType });
    } catch {
      throw new Error("Download failed. Try again.");
    } finally {
      reader.releaseLock();
    }
  } else {
    blob = await response.blob().catch(() => { throw new Error("Download failed. Try again."); });
  }

  if (!blob.size) throw new Error("Download failed. Try again.");
  const extension = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "video/mp4": "mp4", "audio/mpeg": "mp3" } as Record<string, string>)[blob.type.split(";")[0].trim().toLowerCase()];
  if (!extension) throw new Error("Download failed. Try again.");
  onProgress?.(100);
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `${filename.replace(/\.[a-z0-9]+$/i, "")}.${extension}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
