function extractDownloadFilename(disposition, fallback) {
  if (typeof disposition === "string") {
    const utf8Match = disposition.match(/filename\*\s*=\s*UTF-8''([^;\r\n]+)/i);
    if (utf8Match?.[1]) {
      try {
        return decodeURIComponent(utf8Match[1]);
      } catch {
        // Fall through to quoted ASCII filename
      }
    }
    const asciiMatch = disposition.match(/filename\s*=\s*"([^"\r\n]+)"/i);
    if (asciiMatch?.[1]) return asciiMatch[1];
  }
  return fallback || "cv.pdf";
}

export async function fetchCv(id, { signal, fallback } = {}) {
  const response = await fetch(`/api/admin/applications/${id}/cv?download=1`, {
    credentials: "same-origin",
    cache: "no-store",
    signal,
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const error = new Error(data.error || "Could not download CV. Please try again.");
    error.status = response.status;
    throw error;
  }
  const blob = await response.blob();
  if (!blob.size || /^(text\/html|application\/json)/i.test(blob.type)) {
    throw new Error("Invalid CV file. Please try again.");
  }
  const fileName = extractDownloadFilename(
    response.headers.get("content-disposition"),
    fallback
  );
  return { blob, fileName };
}

export function saveBlob(blob, fileName) {
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
}
