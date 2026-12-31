import {
  FaEdit,
  FaTrashAlt,
  FaUndo,
  FaEye,
  FaUsers,
  FaArrowUp,
  FaArrowDown,
  FaFileArchive,
} from "react-icons/fa";
import { Status } from "./DashboardOverview";
import a from "@/styles/Admin.module.css";
import s from "@/styles/Recruitment.module.css";

export default function RecordsTable({
  items,
  view,
  onEdit,
  onDelete,
  onRestore,
  onReview,
  onApplications,
  onDownloadCvs,
  busy,
  onMove,
  moving = false,
  offset = 0,
  total = 0,
  filtered = false,
}) {
  const applications = view === "applications";
  return (
    <div className={a.tableWrap}>
      <table className={a.table}>
        <thead>
          <tr>
            <th>{applications ? "Candidate" : "Position"}</th>
            <th className={a.secondaryColumn}>
              {applications ? "Position" : "Location"}
            </th>
            {!applications && <th>Applicants</th>}
            <th>Status</th>
            <th className={a.secondaryColumn}>
              {applications ? "Received" : "Deadline"}
            </th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={item.id}>
              <td>
                <div className={a.recordTitle}>
                  {applications ? item.full_name : item.title}
                </div>
                <div className={a.recordMeta}>
                  {applications
                    ? `${item.email}${item.phone ? ` · ${item.phone}` : ""}`
                    : `${item.department} / ${item.type}`}
                </div>
              </td>
              <td className={a.secondaryColumn}>
                {applications ? item.recruitment_jobs?.title : item.location}
              </td>
              {!applications && (
                <td>
                  <button
                    type="button"
                    className={a.applicantCountBtn}
                    title={`View ${item.application_count ?? 0} application(s) for ${item.title}`}
                    onClick={() => onApplications(item)}
                  >
                    <FaUsers />
                    <span>{item.application_count ?? 0}</span>
                    {item.new_application_count > 0 && (
                      <strong className={a.newCountBadge}>
                        +{item.new_application_count} new
                      </strong>
                    )}
                  </button>
                </td>
              )}
              <td>
                <Status value={item.status} />
              </td>
              <td className={a.secondaryColumn}>
                {applications
                  ? new Date(item.created_at).toLocaleDateString("en-GB")
                  : item.deadline || "No deadline"}
              </td>
              <td>
                <div className="flex flex-wrap items-center justify-end gap-1">
                  {applications ? (
                    <button
                      className={s.iconButton}
                      title="Review application"
                      aria-label={`Review ${item.full_name}`}
                      onClick={() => onReview(item.id)}
                    >
                      <FaEye />
                    </button>
                  ) : view === "trash" ? (
                    <>
                      <button
                        disabled={busy}
                        className={s.iconButton}
                        title="Restore as draft"
                        aria-label={`Restore ${item.title}`}
                        onClick={() => onRestore(item)}
                      >
                        <FaUndo />
                      </button>
                      <button
                        disabled={busy}
                        className={`${s.iconButton} ${a.danger}`}
                        title="Permanently delete"
                        aria-label={`Permanently delete ${item.title}`}
                        onClick={() => onDelete(item)}
                      >
                        <FaTrashAlt />
                      </button>
                    </>
                  ) : (
                    <>
                      {onMove &&
                        ["up", "down"].map((direction) => {
                          const delta = direction === "up" ? -1 : 1;
                          const destination = offset + index + delta;
                          const label = `Move ${item.title} ${direction}`;
                          return (
                            <button
                              key={direction}
                              type="button"
                              className={s.iconButton}
                              disabled={
                                busy ||
                                moving ||
                                filtered ||
                                destination < 0 ||
                                destination >= total
                              }
                              title={
                                filtered ? "Clear filters to reorder jobs" : label
                              }
                              aria-label={label}
                              onClick={() =>
                                onMove(item, direction, items[index + delta]?.id)
                              }
                            >
                              {direction === "up" ? <FaArrowUp /> : <FaArrowDown />}
                            </button>
                          );
                        })}
                      <button
                        className={s.iconButton}
                        title="Applications"
                        aria-label={`Applications for ${item.title}`}
                        onClick={() => onApplications(item)}
                      >
                        <FaUsers />
                      </button>
                      <button
                        type="button"
                        className={s.iconButton}
                        title={item.application_count ? "Download All CVs (.zip)" : "No CVs to download"}
                        aria-label={`Download All CVs (.zip) for ${item.title}`}
                        disabled={busy || !item.application_count}
                        onClick={() => onDownloadCvs(item)}
                      >
                        <FaFileArchive />
                      </button>
                      <button
                        className={s.iconButton}
                        title="Edit job"
                        aria-label={`Edit ${item.title}`}
                        onClick={() => onEdit(item)}
                      >
                        <FaEdit />
                      </button>
                      <button
                        className={`${s.iconButton} ${a.danger}`}
                        title="Delete job"
                        aria-label={`Delete ${item.title}`}
                        onClick={() => onDelete(item)}
                      >
                        <FaTrashAlt />
                      </button>
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
