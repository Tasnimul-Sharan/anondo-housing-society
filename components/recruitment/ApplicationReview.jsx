import { Fragment, useEffect, useState } from "react";
import { FaDownload, FaLink, FaSave } from "react-icons/fa";
import Dialog from "./Dialog";
import { apiRequest } from "@/lib/recruitment/client";
import { APPLICATION_STATUSES } from "@/lib/recruitment/validation.mjs";
import s from "@/styles/Recruitment.module.css";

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

export default function ApplicationReview({ id, onClose, onSaved }) {
  const [application, setApplication] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [fallbackLink, setFallbackLink] = useState(null);
  const [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true); setError("");
    try { const data = await apiRequest(`/api/admin/applications/${id}`, {}, true); setApplication(data.application); }
    catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, [id]);
  async function downloadCv() {
    setDownloading(true); setBusy(true); setError(""); setMessage(""); setFallbackLink(null);
    try {
      const response = await fetch(`/api/admin/applications/${id}/cv?download=1`, {
        credentials: "same-origin",
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Could not download CV. Please try again.");
      }
      const blob = await response.blob();
      const fileName = extractDownloadFilename(
        response.headers.get("content-disposition"),
        application?.cv_name
      );
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = fileName;
      anchor.style.display = "none";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
    } catch (err) { setError(err.message); }
    finally { setDownloading(false); setBusy(false); }
  }
  async function copyCvLink() {
    setBusy(true); setError(""); setMessage(""); setFallbackLink(null);
    try {
      const result = await apiRequest(`/api/admin/applications/${id}/cv`, {}, true);
      const shareUrl = new URL(result.url, window.location.origin).toString();
      try {
        await navigator.clipboard.writeText(shareUrl);
        setMessage("CV link copied. It expires in 5 minutes.");
      } catch {
        setFallbackLink({ url: shareUrl, name: result.name });
        setMessage("Use the download link below. It expires in 5 minutes.");
      }
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  async function save(event) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    const body = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await apiRequest(`/api/admin/applications/${id}`, { method: "PATCH", body: JSON.stringify(body) }, true);
      setMessage("Application updated."); onSaved();
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <Dialog title={application?.full_name || "Application details"} onClose={onClose} busy={busy}>
    {error && <p role="alert" className={s.error}>{error}</p>}
    {loading ? <p className={s.empty}>Loading application...</p> : !application ? <button className={s.secondary} onClick={load}>Try again</button> : <>
      <p className={`${s.muted} pt-4`}>{application.recruitment_jobs?.title} / {new Date(application.created_at).toLocaleDateString()}</p>
      <dl className={s.details}>
        {[["Email", "email"], ["Phone", "phone"], ["Address", "address"], ["Education", "education"], ["Experience", "experience"], ["Current company", "current_company"], ["Expected salary", "expected_salary"], ["Availability", "availability"], ["Cover letter", "cover_letter"]].map(([label, key]) => <Fragment key={key}><dt>{label}</dt><dd>{application[key] || "Not provided"}</dd></Fragment>)}
        {application.portfolio_url && <><dt>Portfolio</dt><dd><a href={application.portfolio_url} target="_blank" rel="noopener noreferrer">{application.portfolio_url}</a></dd></>}
        <dt>CV</dt><dd>{application.cv_name} ({Math.ceil(application.cv_bytes / 1024)} KB)</dd>
      </dl>
      <div className={s.row}><button type="button" className={s.secondary} disabled={busy} onClick={downloadCv}><FaDownload />{downloading ? "Downloading..." : "Download CV"}</button><button type="button" className={s.secondary} disabled={busy} onClick={copyCvLink}><FaLink />Copy CV link</button></div>
      {fallbackLink && <p className={s.notice}><a className="underline" href={fallbackLink.url} download={fallbackLink.name}>Download {fallbackLink.name}</a><br />Link expires in 5 minutes.</p>}
      <details className="my-4 text-sm"><summary className="cursor-pointer">Stored Cloudinary URL</summary><p className="mt-2 break-all text-gray-600">{application.cv_url}</p></details>
      <form onSubmit={save} className={s.formSection}>
        <div className={s.grid}>
          <label className={s.field}>Application status<select className={s.input} name="status" defaultValue={application.status} disabled={busy}>{APPLICATION_STATUSES.map(status => <option key={status} value={status}>{status[0].toUpperCase() + status.slice(1)}</option>)}</select></label>
          <label className={`${s.field} ${s.full}`}>Internal notes<textarea className={s.input} name="notes" defaultValue={application.notes} maxLength={10000} disabled={busy} /></label>
        </div>
        <div className={`${s.actions} mt-6`}><button className={s.button} disabled={busy}><FaSave />{busy ? "Please wait..." : "Save review"}</button></div>
      </form>
      {message && <p className={s.success} role="status">{message}</p>}
    </>}
  </Dialog>;
}
