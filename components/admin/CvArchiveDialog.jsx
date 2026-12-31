import { useEffect, useState } from "react";
import Dialog from "@/components/recruitment/Dialog";
import { apiRequest } from "@/lib/recruitment/client";
import { saveBlob } from "@/lib/recruitment/cv-download.mjs";
import a from "@/styles/Admin.module.css";
import s from "@/styles/Recruitment.module.css";

export default function CvArchiveDialog({ filters, onClose }) {
  const [progress, setProgress] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function download() {
      const query = new URLSearchParams({ cv_manifest: "1" });
      if (filters.job) query.set("job_id", filters.job.id);
      if (filters.status) query.set("status", filters.status);
      if (filters.search) query.set("search", filters.search);

      try {
        const { buildCvArchive, archiveName } = await import("@/lib/recruitment/cv-archive.mjs");
        signal.throwIfAborted();
        const { applications } = await apiRequest(
          "/api/admin/applications?" + query,
          { signal },
          true
        );
        signal.throwIfAborted();
        const { blob, count, failed } = await buildCvArchive(
          applications, signal,
          (completed, total) => setProgress({ completed, total })
        );
        signal.throwIfAborted();
        const name = archiveName(filters.job?.title || "All Positions", failed > 0);
        saveBlob(blob, name);
        setResult({ count, failed, name });
      } catch (err) {
        if (signal.aborted) return;
        controller.abort();
        setError(err.message || "Could not download CVs. Please try again.");
      }
    }

    download();
    return () => controller.abort();
  }, [filters, attempt]);

  return (
    <Dialog title="Download CVs (.zip)" onClose={onClose}>
      <p className="mt-4 break-words font-semibold">
        {filters.job?.title || "All positions"}
      </p>
      {(filters.status || filters.search) && (
        <p className={s.muted + " break-words"}>
          {[filters.status, filters.search].filter(Boolean).join(" / ")}
        </p>
      )}
      {error ? (
        <p role="alert" className={s.error}>{error}</p>
      ) : result ? (
        <p role="status" className={result.failed ? s.notice : s.success}>
          Download started: {result.name} ({result.count} {result.count === 1 ? "CV" : "CVs"}).
          {result.failed > 0 && ` ${result.failed} missing. See Missing-CVs.txt in the ZIP.`}
        </p>
      ) : (
        <div className="my-5">
          <p role="status" className={s.muted}>
            {progress
              ? `Downloading ${progress.completed} / ${progress.total} CVs...`
              : "Preparing CV list..."}
          </p>
          <progress
            className={a.cvProgress}
            aria-label="CV download progress"
            value={progress?.completed}
            max={progress?.total}
          />
        </div>
      )}
      <div className={s.actions}>
        <button type="button" className={s.secondary} onClick={onClose}>
          {error || result ? "Close" : "Cancel"}
        </button>
        {error && (
          <button
            type="button"
            className={s.button}
            onClick={() => {
              setProgress(null);
              setError("");
              setAttempt(value => value + 1);
            }}
          >
            Try again
          </button>
        )}
      </div>
    </Dialog>
  );
}
