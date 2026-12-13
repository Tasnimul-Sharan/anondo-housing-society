import { createHmac, timingSafeEqual } from "node:crypto";
import {
  apiHandler,
  database,
  mediaStore,
  requireAdmin,
} from "../../../../../lib/recruitment/server.mjs";
import { RequestError, validId } from "../../../../../lib/recruitment/validation.mjs";

const MIME_BY_EXTENSION = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export function resolveCvFilename(cvName, cvPublicId) {
  const publicExt =
    String(cvPublicId || "")
      .match(/\.(pdf|docx?)$/i)?.[1]
      ?.toLowerCase() || "";
  const rawBase = String(cvName || "")
    .split(/[\\/]/)
    .pop() || "";
  let cleaned = rawBase
    .replace(/[\x00-\x1f\x7f]/g, "")
    .replace(/[<>:"/\\|?*]/g, "_")
    .trim();

  if (!cleaned) {
    return publicExt ? `cv.${publicExt}` : "cv.pdf";
  }
  if (!/\.(pdf|docx?)$/i.test(cleaned)) {
    return `${cleaned}.${publicExt || "pdf"}`;
  }
  return cleaned;
}

export function buildContentDisposition(fileName) {
  const extMatch = fileName.match(/(\.[a-z0-9]+)$/i);
  const ext = extMatch ? extMatch[1] : "";
  const stem = ext ? fileName.slice(0, -ext.length) : fileName;
  const asciiStem = stem
    .replace(/[^\x20-\x7e]/g, "_")
    .replace(/["\\]/g, "_")
    .trim();
  const hasAsciiAlnum = /[a-z0-9]/i.test(asciiStem);
  const asciiFallback = `${hasAsciiAlnum ? asciiStem : "cv"}${ext.replace(/["\\]/g, "")}`;
  const encodedUtf8 = encodeURIComponent(fileName).replace(
    /['()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`
  );
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedUtf8}`;
}

function contentTypeForFilename(fileName, upstreamType) {
  const ext = fileName.split(".").pop()?.toLowerCase() || "";
  return MIME_BY_EXTENSION[ext] || upstreamType || "application/octet-stream";
}

function signCvDownload(id, expiresAt, secret) {
  return createHmac("sha256", secret)
    .update(`cv-download:${id}:${expiresAt}`)
    .digest("hex");
}

function verifyCvDownloadSignature(id, expiresAtRaw, signatureRaw, secret) {
  if (
    typeof expiresAtRaw !== "string" ||
    !/^\d{1,12}$/.test(expiresAtRaw) ||
    typeof signatureRaw !== "string" ||
    !/^[0-9a-f]{64}$/i.test(signatureRaw)
  ) {
    throw new RequestError("Invalid CV download link.", 401);
  }
  const expiresAt = Number(expiresAtRaw);
  if (!Number.isSafeInteger(expiresAt) || expiresAt < Math.floor(Date.now() / 1000)) {
    throw new RequestError(
      "This CV download link has expired. Generate a new link from the admin panel.",
      401
    );
  }
  const expected = Buffer.from(signCvDownload(id, expiresAt, secret), "hex");
  const actual = Buffer.from(signatureRaw, "hex");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) {
    throw new RequestError("Invalid CV download link.", 401);
  }
}

function resolveOrigin(req) {
  const rawHost = String(req.headers?.["x-forwarded-host"] || req.headers?.host || "")
    .split(",")[0]
    .trim();
  if (rawHost && /^[a-z0-9.-]+(?::\d{1,5})?$/i.test(rawHost)) {
    const forwardedProto = String(req.headers?.["x-forwarded-proto"] || "")
      .split(",")[0]
      .trim()
      .toLowerCase();
    const isLocal = /^(localhost|127\.0\.0\.1)(:\d+)?$/i.test(rawHost);
    const proto =
      forwardedProto === "http" || forwardedProto === "https"
        ? forwardedProto
        : isLocal
        ? "http"
        : "https";
    return `${proto}://${rawHost}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  return "https://anondohousing.com";
}

export default apiHandler(["GET"], async (req, res) => {
  const db = database();
  const media = mediaStore();
  const id = validId(req.query.id);
  const directDownload =
    req.query.download === "1" || req.query.download === "true";

  if (directDownload && (req.query.signature || req.query.expires_at)) {
    verifyCvDownloadSignature(
      id,
      req.query.expires_at,
      req.query.signature,
      process.env.CLOUDINARY_API_SECRET
    );
  } else {
    await requireAdmin(req, db);
  }

  const { rows } = await db.query(
    "SELECT cv_public_id, cv_name FROM public.recruitment_applications WHERE id = $1 LIMIT 1",
    [id]
  );
  if (!rows.length) {
    throw new RequestError("Application not found.", 404);
  }

  const fileName = resolveCvFilename(rows[0].cv_name, rows[0].cv_public_id);

  if (directDownload) {
    const upstreamUrl = media.utils.private_download_url(rows[0].cv_public_id, "", {
      resource_type: "raw",
      type: "authenticated",
      attachment: true,
      expires_at: Math.floor(Date.now() / 1000) + 60,
    });
    const upstream = await fetch(upstreamUrl, {
      signal: AbortSignal.timeout(30_000),
    });
    if (!upstream.ok) {
      throw new RequestError(
        "We could not retrieve this CV file right now. Please try again.",
        502
      );
    }
    const buffer = Buffer.from(await upstream.arrayBuffer());
    res.setHeader(
      "Content-Type",
      contentTypeForFilename(fileName, upstream.headers.get("content-type"))
    );
    res.setHeader("Content-Disposition", buildContentDisposition(fileName));
    res.setHeader("Content-Length", String(buffer.length));
    res.status(200);
    return res.end(buffer);
  }

  const expiresIn = 300;
  const expiresAt = Math.floor(Date.now() / 1000) + expiresIn;
  const signature = signCvDownload(id, expiresAt, process.env.CLOUDINARY_API_SECRET);
  const url = `${resolveOrigin(req)}/api/admin/applications/${id}/cv?download=1&expires_at=${expiresAt}&signature=${signature}`;
  res.status(200).json({ url, name: fileName, expires_in: expiresIn });
});
