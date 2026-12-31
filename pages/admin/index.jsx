import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import Head from "next/head";
import Link from "next/link";
import {
  FaPlus,
  FaSyncAlt,
  FaArrowLeft,
  FaArrowRight,
  FaTrashAlt,
  FaBriefcase,
  FaFileArchive,
  FaTimes,
} from "react-icons/fa";
import { authClient, apiRequest } from "@/lib/recruitment/client";
import { useNeonLiveSync } from "@/lib/recruitment/realtime-client";
import { notifyJobsChanged } from "@/lib/recruitment/events";
import { APPLICATION_STATUSES } from "@/lib/recruitment/validation.mjs";
import AdminShell from "@/components/admin/AdminShell";
import DashboardOverview from "@/components/admin/DashboardOverview";
import RecordsTable from "@/components/admin/RecordsTable";
import CvArchiveDialog from "@/components/admin/CvArchiveDialog";
import PasswordChangeDialog from "@/components/admin/PasswordChangeDialog";
import JobEditor from "@/components/recruitment/JobEditor";
import ApplicationReview from "@/components/recruitment/ApplicationReview";
import Dialog from "@/components/recruitment/Dialog";
import s from "@/styles/Recruitment.module.css";
import a from "@/styles/Admin.module.css";

const titles = {
  overview: ["Dashboard", "Anondo Housing Society"],
  jobs: ["Job positions", "Published positions and drafts"],
  applications: ["Applications", "Candidate submissions and per-position counts"],
  trash: ["Trash", "Deleted positions"],
};

export default function AdminPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState("");
  const [view, setView] = useState("overview");
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [jobFilter, setJobFilter] = useState(null);
  const [jobCounts, setJobCounts] = useState([]);
  const [allPositionsTotal, setAllPositionsTotal] = useState(0);
  const [items, setItems] = useState([]);
  const [overview, setOverview] = useState(null);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState(null);
  const [reviewing, setReviewing] = useState(null);
  const [cvExport, setCvExport] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [busy, setBusy] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [confirmation, setConfirmation] = useState("");
  const [cleanupPending, setCleanupPending] = useState(0);
  const [deletionSetupRequired, setDeletionSetupRequired] = useState(false);
  const [orderSetupRequired, setOrderSetupRequired] = useState(false);
  const [moveError, setMoveError] = useState("");
  const [moving, setMoving] = useState(false);
  const pendingMove = useRef(null);
  const currentJobsList = useRef(null);
  const permanent = deleting?.status === "archived";

  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const data = await apiRequest("/api/admin/session", {}, true);
        if (active) setUser(data.user);
      } catch (err) {
        if (err?.status === 401) {
          await authClient().signOut().catch(() => {});
          if (active) router.replace("/admin/login");
          return;
        }
        if (active) setAuthError(err.message);
      }
    }
    check();
    return () => {
      active = false;
    };
  }, [router]);

  useNeonLiveSync("/api/admin/live", {
    admin: true,
    enabled: Boolean(user),
    onChange: () => {
      if (!document.hidden) setRevision((v) => v + 1);
    },
  });

  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    const query = new URLSearchParams({ page: String(page) });
    const endpoint =
      view === "overview"
        ? "overview"
        : view === "applications"
        ? "applications"
        : "jobs";
    if (status) query.set("status", status);
    if (view === "trash") query.set("trash", "true");
    if ((view === "jobs" || view === "applications") && search.trim()) {
      query.set("search", search.trim());
    }
    if (view === "applications" && jobFilter) {
      query.set("job_id", jobFilter.id);
    }

    async function loadList(quiet = false) {
      try {
        if (view === "jobs" && pendingMove.current) {
          await pendingMove.current.catch(() => {});
        }
        if (controller.signal.aborted) return;
        const data = await apiRequest(
          "/api/admin/" + endpoint + "?" + query,
          { signal: controller.signal },
          true
        );
        if (controller.signal.aborted) return;
        if (view === "overview") {
          setOverview(data);
        } else {
          const lastPage = Math.max(1, Math.ceil(data.total / 20));
          if (page > lastPage) {
            setPage(lastPage);
            return;
          }
          setItems(data[endpoint]);
          setTotal(data.total);
          if (view === "applications") {
            setJobCounts(data.jobCounts || []);
            setAllPositionsTotal(data.allPositionsTotal ?? data.total ?? 0);
          }
          if (view === "jobs") {
            setOrderSetupRequired(Boolean(data.orderSetupRequired));
          }
          if (view === "trash") {
            setCleanupPending(data.cleanupPending);
            setDeletionSetupRequired(Boolean(data.deletionSetupRequired));
          }
        }
      } catch (err) {
        if (controller.signal.aborted) return;
        if (err?.status === 401) {
          router.replace("/admin/login");
          return;
        }
        if (quiet) {
          setMoveError(
            "Could not verify the latest order. Use Refresh to try again."
          );
        } else {
          setError(err.message);
        }
      } finally {
        if (!quiet && !controller.signal.aborted) setLoading(false);
      }
    }

    currentJobsList.current = view === "jobs" ? loadList : null;
    const timer = setTimeout(loadList, search ? 250 : 0);
    return () => {
      currentJobsList.current = null;
      clearTimeout(timer);
      controller.abort();
    };
  }, [user, view, page, status, search, jobFilter, revision, router]);

  function navigate(next) {
    setMoveError("");
    setView(next);
    setPage(1);
    setStatus("");
    setSearch("");
    setJobFilter(null);
    setItems([]);
    setError("");
    setNotice("");
  }

  function refreshed() {
    setRevision((value) => value + 1);
  }

  async function moveJob(job, direction, neighborId) {
    const list = currentJobsList.current;
    if (!list || pendingMove.current || moving || busy || status || search.trim()) {
      return;
    }
    const from = items.findIndex((item) => item.id === job.id);
    if (from < 0) return;
    const to = from + (direction === "up" ? -1 : 1);
    const previousItems = items;
    if (neighborId && items[to]) {
      const next = items.slice();
      [next[from], next[to]] = [next[to], next[from]];
      setItems(next);
    }
    setMoving(true);
    setMoveError("");
    const save = apiRequest(
      "/api/admin/jobs/reorder",
      {
        method: "POST",
        body: JSON.stringify({ id: job.id, direction, neighborId }),
      },
      true
    );
    pendingMove.current = save;
    try {
      await save;
      if (!neighborId && currentJobsList.current === list) await list(true);
    } catch (err) {
      if (currentJobsList.current === list) {
        if (neighborId) setItems(previousItems);
        setMoveError(err.message);
        await list(true);
      }
    } finally {
      pendingMove.current = null;
      setMoving(false);
    }
  }

  async function logout() {
    try {
      await authClient().signOut();
    } finally {
      setUser(null);
      router.replace("/admin/login");
    }
  }

  async function removeJob() {
    setBusy(true);
    setDeleteError("");
    try {
      const result = await apiRequest(
        "/api/admin/jobs/" + deleting.id + (permanent ? "?permanent=true" : ""),
        {
          method: "DELETE",
          ...(permanent ? { body: JSON.stringify({ confirmation }) } : {}),
        },
        true
      );
      notifyJobsChanged();
      setDeleting(null);
      setNotice(
        permanent
          ? result.cleanup.pending === 0
            ? "Job, applications and CVs permanently deleted."
            : "Job and applications permanently deleted. CV cleanup is pending; use Retry CV cleanup in Trash."
          : "Job moved to Trash and removed from the careers page."
      );
      refreshed();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function retryCleanup() {
    setBusy(true);
    setError("");
    try {
      const result = await apiRequest(
        "/api/admin/cv-cleanup",
        { method: "POST" },
        true
      );
      setNotice(
        result.pending
          ? `${result.pending} CV files still pending. Retry to continue cleanup.`
          : "All pending CV files have been deleted."
      );
      refreshed();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function restoreJob(job) {
    setBusy(true);
    setError("");
    try {
      await apiRequest(
        "/api/admin/jobs/" + job.id,
        { method: "PATCH", body: JSON.stringify({ ...job, status: "draft" }) },
        true
      );
      notifyJobsChanged();
      setNotice("Job restored as a draft. You can publish it from Jobs.");
      refreshed();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  function showApplications(job) {
    navigate("applications");
    setJobFilter({ id: job.id, title: job.title });
  }

  return (
    <div className={s.scope}>
      <Head>
        <title>Administration | Anondo Housing Society</title>
        <meta name="robots" content="noindex,nofollow" />
      </Head>
      {!user ? (
        <main className={s.main}>
          {authError ? (
            <>
              <p className={s.error} role="alert">
                {authError}
              </p>
              <Link href="/admin/login" className={s.button}>
                Go to sign in
              </Link>
            </>
          ) : (
            <p role="status">Checking account...</p>
          )}
        </main>
      ) : (
        <AdminShell
          user={user}
          view={view}
          onNavigate={navigate}
          onSignOut={logout}
          onPasswordChange={() => setChangingPassword(true)}
        >
          <div className={a.titleRow}>
            <div>
              <h1>{titles[view][0]}</h1>
              <p className={a.subtitle}>{titles[view][1]}</p>
            </div>
            <div className={s.row}>
              <Link
                href="/career-opportunities"
                target="_blank"
                rel="noopener noreferrer"
                className={s.secondary}
              >
                View careers
              </Link>
              <button className={s.button} onClick={() => setEditing({})}>
                <FaPlus />
                Post a job
              </button>
            </div>
          </div>

          {notice && (
            <p className={s.success} role="status">
              {notice}
              {notice.startsWith("Job published") && (
                <>
                  {" "}
                  <Link
                    href="/career-opportunities"
                    target="_blank"
                    className="underline"
                  >
                    View careers
                  </Link>
                </>
              )}
            </p>
          )}

          {view === "trash" && deletionSetupRequired && (
            <p className={s.notice}>
              Permanent deletion needs a database update: run{" "}
              <code>npm run db:migrate</code>.
            </p>
          )}

          {view === "trash" && cleanupPending > 0 && (
            <div className={s.notice} role="status">
              {cleanupPending} CV files pending deletion.{" "}
              <button
                className={s.secondary}
                disabled={busy}
                onClick={retryCleanup}
              >
                {busy ? "Cleaning up..." : "Retry CV cleanup"}
              </button>
            </div>
          )}

          {/* Per-Job Applicant Count Breakdown Cards inside Applications */}
          {view === "applications" && jobCounts.length > 0 && (
            <section
              className={a.jobSummaryPanel}
              aria-label="Applicants by position"
            >
              <div className={a.jobSummaryHead}>
                <span className={a.jobSummaryLabel}>
                  <FaBriefcase /> Applicants by position
                  {status ? ` (${status})` : ""}
                </span>
                {jobFilter && (
                  <button
                    type="button"
                    className={a.clearJobLink}
                    onClick={() => {
                      setJobFilter(null);
                      setPage(1);
                    }}
                  >
                    <FaTimes /> Show all positions ({allPositionsTotal})
                  </button>
                )}
              </div>
              <div className={a.jobChips}>
                <button
                  type="button"
                  aria-pressed={!jobFilter}
                  className={a.jobChip}
                  onClick={() => {
                    setJobFilter(null);
                    setPage(1);
                  }}
                >
                  <span className={a.jobChipTitle}>All positions</span>
                  <strong className={a.jobChipCount}>{allPositionsTotal}</strong>
                </button>
                {jobCounts.map((job) => {
                  const active = jobFilter?.id === job.id;
                  return (
                    <button
                      key={job.id}
                      type="button"
                      aria-pressed={active}
                      className={a.jobChip}
                      onClick={() => {
                        setJobFilter(
                          active ? null : { id: job.id, title: job.title }
                        );
                        setPage(1);
                      }}
                    >
                      <span className={a.jobChipTitle}>{job.title}</span>
                      <span className={a.jobChipBadges}>
                        <strong className={a.jobChipCount}>{job.count}</strong>
                        {!status && job.new_count > 0 && (
                          <span className={a.jobChipNew}>
                            {job.new_count} new
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {view !== "overview" && (
            <div className={a.toolbar}>
              {["jobs", "applications"].includes(view) && (
                <input
                  className={a.input + " " + a.search}
                  aria-label={view === "jobs" ? "Search jobs" : "Search candidates"}
                  placeholder={
                    view === "jobs"
                      ? "Search positions..."
                      : "Search candidate name, email or phone..."
                  }
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setPage(1);
                  }}
                />
              )}

              {view === "applications" && jobCounts.length > 0 && (
                <select
                  className={a.input + " " + a.positionSelect}
                  aria-label="Filter by position"
                  value={jobFilter?.id || ""}
                  onChange={(event) => {
                    const selected = jobCounts.find(
                      (j) => j.id === event.target.value
                    );
                    setJobFilter(
                      selected
                        ? { id: selected.id, title: selected.title }
                        : null
                    );
                    setPage(1);
                  }}
                >
                  <option value="">All positions ({allPositionsTotal})</option>
                  {jobCounts.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title} ({job.count})
                    </option>
                  ))}
                </select>
              )}

              {["jobs", "applications"].includes(view) && (
                <select
                  className={a.input}
                  aria-label="Filter status"
                  value={status}
                  onChange={(event) => {
                    setStatus(event.target.value);
                    setPage(1);
                  }}
                >
                  <option value="">All statuses</option>
                  {(view === "jobs"
                    ? ["published", "draft", "closed"]
                    : APPLICATION_STATUSES
                  ).map((value) => (
                    <option key={value} value={value}>
                      {value[0].toUpperCase() + value.slice(1)}
                    </option>
                  ))}
                </select>
              )}

              {jobFilter && (
                <button
                  className={s.secondary}
                  onClick={() => {
                    setJobFilter(null);
                    setPage(1);
                  }}
                >
                  Clear filter: {jobFilter.title}
                </button>
              )}

              <span className={s.muted}>
                {loading ? "Loading..." : total + " records"}
              </span>
              {view === "applications" && (jobFilter || status || search.trim()) && (
                <button
                  type="button"
                  className={s.secondary}
                  disabled={loading || !total || Boolean(error) || busy}
                  title="Download CVs matching all current filters"
                  onClick={() => setCvExport({ job: jobFilter, status, search: search.trim() })}
                >
                  <FaFileArchive />
                  Download CVs (.zip)
                </button>
              )}
              <button
                className={s.iconButton}
                aria-label="Refresh"
                title="Refresh"
                disabled={loading}
                onClick={refreshed}
              >
                <FaSyncAlt />
              </button>
            </div>
          )}

          {error && (
            <p className={s.error} role="alert">
              {error}{" "}
              <button className={s.secondary} onClick={refreshed}>
                Try again
              </button>
            </p>
          )}
          {view === "jobs" && orderSetupRequired && (
            <p className={s.notice}>
              To enable job ordering, run <code>npm run db:migrate</code>.
            </p>
          )}
          {view === "jobs" && moveError && (
            <p className={s.error} role="alert">
              {moveError}
            </p>
          )}

          {loading ? (
            <p className={s.empty} role="status">
              Loading...
            </p>
          ) : (
            !error &&
            (view === "overview" ? (
              overview && (
                <DashboardOverview
                  data={overview}
                  onNavigate={navigate}
                  onEdit={setEditing}
                  onReview={setReviewing}
                />
              )
            ) : (
              <RecordsTable
                items={items}
                view={view}
                onEdit={setEditing}
                onDelete={(job) => {
                  setDeleting(job);
                  setDeleteError("");
                  setConfirmation("");
                }}
                onRestore={restoreJob}
                onReview={setReviewing}
                onApplications={showApplications}
                onDownloadCvs={(job) => setCvExport({ job: { id: job.id, title: job.title } })}
                busy={busy}
                onMove={view === "jobs" && !orderSetupRequired ? moveJob : null}
                moving={moving}
                offset={(page - 1) * 20}
                total={total}
                filtered={Boolean(status || search.trim())}
              />
            ))
          )}

          {view !== "overview" && total > 20 && !loading && !error && (
            <div className={s.pagination}>
              <button
                className={s.iconButton}
                aria-label="Previous page"
                title="Previous page"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                <FaArrowLeft />
              </button>
              <span>
                {page} / {Math.ceil(total / 20)}
              </span>
              <button
                className={s.iconButton}
                aria-label="Next page"
                title="Next page"
                disabled={page * 20 >= total}
                onClick={() => setPage(page + 1)}
              >
                <FaArrowRight />
              </button>
            </div>
          )}

          {editing && (
            <JobEditor
              job={editing}
              onClose={() => setEditing(null)}
              onSaved={(job) => {
                setEditing(null);
                navigate("jobs");
                setNotice(
                  job.status === "published"
                    ? "Job published. It is now available on the careers page."
                    : job.status === "draft"
                    ? "Draft saved."
                    : "Job updated."
                );
                refreshed();
              }}
            />
          )}
          {cvExport && (
            <CvArchiveDialog filters={cvExport} onClose={() => setCvExport(null)} />
          )}
          {reviewing && (
            <ApplicationReview
              id={reviewing}
              onClose={() => setReviewing(null)}
              onSaved={refreshed}
            />
          )}
          {changingPassword && (
            <PasswordChangeDialog
              user={user}
              onClose={() => setChangingPassword(false)}
              onSaved={() => {
                setChangingPassword(false);
                setNotice("Password updated successfully.");
              }}
            />
          )}
          {deleting && (
            <Dialog
              title={
                permanent ? "Permanently delete this job?" : "Delete this job?"
              }
              busy={busy}
              onClose={() => setDeleting(null)}
            >
              <p className="mt-5 font-semibold">{deleting.title}</p>
              <p className="my-5 text-sm leading-7 text-gray-600">
                {permanent
                  ? "This permanently deletes the job, every associated application and their uploaded CV files from Cloudinary. This cannot be undone."
                  : "This job will be removed from the careers page and moved to Trash. Existing applications and CVs will be retained. You can restore it later."}
              </p>
              {permanent && (
                <label className={s.field}>
                  Type the exact job title to confirm
                  <input
                    className={s.input}
                    value={confirmation}
                    onChange={(event) => setConfirmation(event.target.value)}
                    disabled={busy}
                    autoComplete="off"
                  />
                </label>
              )}
              {deleteError && (
                <p role="alert" className={s.error}>
                  {deleteError}
                </p>
              )}
              <div className={s.actions}>
                <button
                  className={s.secondary}
                  disabled={busy}
                  onClick={() => setDeleting(null)}
                >
                  Cancel
                </button>
                <button
                  className={s.button + " !bg-red-600 !border-red-600"}
                  disabled={
                    busy || (permanent && confirmation !== deleting.title)
                  }
                  onClick={removeJob}
                >
                  <FaTrashAlt />
                  {busy
                    ? "Deleting..."
                    : permanent
                    ? "Permanently delete"
                    : "Delete job"}
                </button>
              </div>
            </Dialog>
          )}
        </AdminShell>
      )}
    </div>
  );
}
AdminPage.adminPage = true;
