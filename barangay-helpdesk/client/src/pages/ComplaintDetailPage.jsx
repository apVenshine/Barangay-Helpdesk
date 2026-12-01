import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getComplaint, deleteComplaint } from "../api.js";
import { formatDate, formatDateTime } from "../format.js";
import StatusBadge from "../components/StatusBadge.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import Message from "../components/Message.jsx";

export default function ComplaintDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // { status, message }
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    getComplaint(id)
      .then((data) => {
        if (!cancelled) setComplaint(data);
      })
      .catch((err) => {
        if (!cancelled) setError({ status: err.status, message: err.message });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  async function confirmDelete() {
    setDeleting(true);
    try {
      await deleteComplaint(complaint.complaint_id);
      navigate("/", { state: { message: `Complaint "${complaint.complaint_title}" was deleted.` } });
    } catch (err) {
      setActionError(err.message);
      setDeleting(false);
      setConfirming(false);
    }
  }

  if (loading) return <p className="muted" role="status">Loading complaint…</p>;

  if (error && error.status === 404) {
    return (
      <div className="card center">
        <h1>Complaint not found</h1>
        <p>This complaint may have been deleted, or the link is wrong.</p>
        <Link to="/" className="btn primary">Back to complaints</Link>
      </div>
    );
  }
  if (error) {
    return (
      <>
        <Message type="error">{error.message}</Message>
        <Link to="/" className="btn">Back to complaints</Link>
      </>
    );
  }

  const c = complaint;
  return (
    <>
      <p><Link to="/">← Back to complaints</Link></p>
      <div className="page-head">
        <h1>{c.complaint_title}</h1>
        <div className="actions">
          <Link to={`/complaints/${c.complaint_id}/edit`} className="btn primary">Edit</Link>
          <button type="button" className="btn danger-outline" onClick={() => setConfirming(true)}>
            Delete
          </button>
        </div>
      </div>

      {actionError && <Message type="error">{actionError}</Message>}

      <div className="card">
        <dl className="details">
          <div><dt>Complaint no.</dt><dd>{c.complaint_id}</dd></div>
          <div><dt>Status</dt><dd><StatusBadge status={c.current_status} /></dd></div>
          <div><dt>Category</dt><dd>{c.category_name}</dd></div>
          <div><dt>Filed by</dt><dd>{c.resident_name}</dd></div>
          <div><dt>Assigned to</dt><dd>{c.staff_name || "Unassigned"}</dd></div>
          <div><dt>Incident location</dt><dd>{c.incident_location}</dd></div>
          <div><dt>Incident date</dt><dd>{formatDate(c.incident_date)}</dd></div>
          <div><dt>Submitted</dt><dd>{formatDateTime(c.submission_date)}</dd></div>
          <div className="wide"><dt>Description</dt><dd className="prewrap">{c.complaint_description}</dd></div>
        </dl>
      </div>

      <ConfirmDialog
        open={confirming}
        title="Delete this complaint?"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setConfirming(false)}
      >
        <p>
          <strong>{c.complaint_title}</strong> will be permanently removed, along with its status
          history. This cannot be undone.
        </p>
      </ConfirmDialog>
    </>
  );
}
