import { Zip, ZipPassThrough } from "fflate";
import { fetchCv } from "./cv-download.mjs";

const encoder = new TextEncoder();

function safeName(value, limit, fallback) {
  const clean = value.normalize("NFC")
    .replace(/[\x00-\x1f\x7f<>:"/\\|?*\u202a-\u202e\u2066-\u2069]+/g, "_")
    .replace(/^[. ]+/, "");
  // Bound UTF-8 bytes, not JS character count, for cross-platform extraction.
  const bytes = encoder.encode(clean);
  const clipped = new TextDecoder().decode(bytes.subarray(0, limit), { stream: true });
  const name = clipped.replace(/[. ]+$/, "") || fallback;
  return /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(name) ? "_" + name : name;
}

export function archiveName(position, partial) {
  const stem = safeName(position, 180, "Applications").replace(/\s+/g, "-");
  return `${stem}-CVs${partial ? "-partial" : ""}.zip`;
}

function entryName(candidate, original, used) {
  const file = original.split(/[\\/]/).pop();
  const extension = file.match(/\.(pdf|docx?)$/i)?.[0] || ".pdf";
  const base = safeName(file.replace(/\.(pdf|docx?)$/i, ""), 112, "CV");
  const prefix = `${safeName(candidate, 110, "Candidate")} - ${base}`;
  let name = prefix + extension;
  for (let n = 2; used.has(name.toLowerCase()); n++) {
    name = `${prefix} (${n})${extension}`;
  }
  used.add(name.toLowerCase());
  return name;
}

async function retrieveCv(record, signal) {
  for (let attempt = 0; attempt < 3; attempt++) {
    signal.throwIfAborted();
    try {
      const file = await fetchCv(record.id, { signal });
      if (file.blob.size === record.cv_bytes) return file;
    } catch (error) {
      signal.throwIfAborted();
      if (error.status === 401 || error.status === 403) throw error;
      if (error.status < 500 && error.status !== 429) return null;
    }
    if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 600 * (attempt + 1)));
  }
  return null;
}

export async function buildCvArchive(records, signal, onProgress) {
  const total = records.length;
  if (!total) throw new Error("No matching CVs found.");
  // ZIP32 offsets include both headers and filenames, in addition to the file data.
  if (records.reduce((sum, record) => sum + record.cv_bytes + 1024, 0) >= 2 ** 32) {
    throw new Error("This ZIP would exceed 4 GB. Narrow the filters and try again.");
  }

  const used = new Set();
  const missing = [];
  const parts = [];
  // Pass through already compressed documents. Keep finished chunks out of the JS heap.
  const zip = new Zip((error, chunk) => {
    if (error) throw error;
    parts.push(new Blob([chunk]));
  });
  function add(name, bytes) {
    const entry = new ZipPassThrough(name);
    zip.add(entry);
    entry.push(bytes, true);
  }

  let next = 0;
  let completed = 0;
  onProgress(0, total);
  async function worker() {
    while (next < total) {
      const record = records[next++];
      const file = await retrieveCv(record, signal);
      signal.throwIfAborted();
      if (file) {
        const bytes = new Uint8Array(await file.blob.arrayBuffer());
        signal.throwIfAborted();
        add(entryName(record.full_name, file.fileName, used), bytes);
      } else {
        missing.push(`${record.full_name} (application ${record.id})`);
      }
      onProgress(++completed, total);
    }
  }

  await Promise.all(Array.from({ length: Math.min(4, total) }, worker));
  if (missing.length === total) throw new Error("No CVs could be downloaded. Please try again.");
  if (missing.length) {
    add("Missing-CVs.txt", encoder.encode(missing.join("\r\n")));
  }
  zip.end();
  return {
    blob: new Blob(parts, { type: "application/zip" }),
    count: total - missing.length,
    failed: missing.length,
  };
}
