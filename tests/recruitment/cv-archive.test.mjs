import test from "node:test";
import assert from "node:assert/strict";
import { unzipSync, strFromU8 } from "fflate";
import { archiveName, buildCvArchive } from "../../lib/recruitment/cv-archive.mjs";

const signal = () => new AbortController().signal;
const record = (id, full_name = "Applicant") => ({ id, full_name, cv_bytes: 5 });
function cv(file = "CV.pdf", bytes = "%PDF-") {
  return new Response(bytes, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="cv.pdf"; filename*=UTF-8''${encodeURIComponent(file)}`,
    },
  });
}
async function unpack(blob) {
  assert.equal(blob.type, "application/zip");
  return unzipSync(new Uint8Array(await blob.arrayBuffer()));
}

test("100 CVs: bounded downloads, progress, original names and no overwritten files", async t => {
  let active = 0;
  let peak = 0;
  const seen = new Set();
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.credentials, "same-origin");
    assert.match(url, /^\/api\/admin\/applications\/\d+\/cv\?download=1$/);
    seen.add(url);
    peak = Math.max(peak, ++active);
    await new Promise(resolve => setImmediate(resolve));
    active--;
    return cv("সিভি.pdf");
  });
  const progress = [];
  const records = Array.from({ length: 100 }, (_, id) => record(id, "তামিম"));
  const result = await buildCvArchive(records, signal(), (done, total) => progress.push([done, total]));
  assert.equal(result.count, 100);
  assert.equal(result.failed, 0);
  assert.equal(seen.size, 100);
  assert.ok(peak > 1 && peak <= 4);
  assert.deepEqual(progress, Array.from({ length: 101 }, (_, i) => [i, 100]));
  const files = await unpack(result.blob);
  assert.equal(Object.keys(files).length, 100);
  assert.equal(strFromU8(files["তামিম - সিভি.pdf"]), "%PDF-");
  assert.equal(strFromU8(files["তামিম - সিভি (100).pdf"]), "%PDF-");
  assert.equal(archiveName("Sales Manager"), "Sales-Manager-CVs.zip");
});

test("paths are flattened, duplicate casing is safe and long UTF-8 filenames retain extensions", async t => {
  t.mock.method(globalThis, "fetch", async () => cv("../Application.docx"));
  const records = [record(1, "../ALex"), record(2, "../alex"), record(3, "আ".repeat(150))];
  const result = await buildCvArchive(records, signal(), () => {});
  const names = Object.keys(await unpack(result.blob));
  assert.equal(new Set(names.map(s => s.toLowerCase())).size, 3);
  for (const name of names) {
    assert.doesNotMatch(name, /[\\/\uFFFD]/);
    assert.ok(Buffer.byteLength(name) <= 255);
    assert.ok(name.endsWith(".docx"));
  }
  assert.doesNotMatch(archiveName("../Cook: Chef?", true), /[\\/:?]/);
});

test("transient errors retry, missing CVs are reported and an empty ZIP is never saved", async t => {
  let attempts = 0;
  t.mock.method(globalThis, "fetch", async url => {
    if (url.includes("/1/")) return ++attempts === 1 ? new Response("", { status: 502 }) : cv();
    return new Response("", { status: 404 });
  });
  const result = await buildCvArchive([record(1), record(2, "Missing Person")], signal(), () => {});
  assert.equal(attempts, 2);
  assert.equal(result.count, 1);
  assert.equal(result.failed, 1);
  const files = await unpack(result.blob);
  assert.match(strFromU8(files["Missing-CVs.txt"]), /Missing Person/);
  assert.equal(strFromU8(files["Applicant - CV.pdf"]), "%PDF-");
  await assert.rejects(buildCvArchive([record(2)], signal(), () => {}), /No CVs/);
  await assert.rejects(buildCvArchive([], signal(), () => {}), /No matching/);
});

test("cancellation, oversize and lost authorization stop the export", async t => {
  const request = t.mock.method(globalThis, "fetch", async () => new Response("", { status: 401 }));
  const files = [record(1)];
  await assert.rejects(buildCvArchive(files, AbortSignal.abort(), () => {}), { name: "AbortError" });
  await assert.rejects(buildCvArchive([{ ...record(1), cv_bytes: 2 ** 32 }], signal(), () => {}), /4 GB/);
  assert.equal(request.mock.callCount(), 0);
  await assert.rejects(buildCvArchive(files, signal(), () => {}), { status: 401 });
  assert.equal(request.mock.callCount(), 1);
});
