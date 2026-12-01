import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { getComplaints, deleteComplaint } from "../api.js";
import useLookups from "../useLookups.js";
import SearchBar from "../components/SearchBar.jsx";
import ComplaintTable from "../components/ComplaintTable.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import Message from "../components/Message.jsx";

export default function ComplaintListPage() {
  const location = useLocation();
  const lookups = useLookups();

  const [flash, setFlash] = useState(location.state?.message || "");
  const [q, setQ] = useState("");
  const [search, setSearch] = useState(""); // q after a short typing pause
  const [status, setStatus] = useState("");
  const [categoryId, setCategoryId] = useState("");

  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState("");

  // Do not show the success message again after a browser refresh
  useEffect(() => {
    if (location.state?.message) window.history.replaceState({}, "");
  }, [location.state]);

  // Wait 300 ms after the last keystroke before searching
  useEffect(() => {
    const timer = setTimeout(() => setSearch(q.trim()), 300);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getComplaints({ q: search, status, categoryId })
      .then((data) => {
        if (cancelled) return;
        setComplaints(data);
        setError("");
        setHasLoaded(true);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [search, status, categoryId, reloadKey]);

  async function confirmDelete() {
    setDeleting(true);
    setActionError("");
    try {
      await deleteComplaint(toDelete.complaint_id);
      setComplaints((list) => list.filter((c) => c.complaint_id !== toDelete.complaint_id));
      setFlash(`Complaint "${toDelete.complaint_title}" was deleted.`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  const filtersActive = Boolean(q || status || categoryId);
  function clearFilters() {
    setQ("");
    setSearch("");
    setStatus("");
    setCategoryId("");
  }

  let content;
  if (!hasLoaded && loading) {
    content = <p className="muted" role="status">Loading complaints…</p>;
  } else if (error) {
    content = (
      <Message type="error">
        {error}{" "}
        <button type="button" className="btn small" onClick={() => setReloadKey((k) => k + 1)}>
          Try again
        </button>
      </Message>
    );
  } else if (complaints.length === 0) {
    content = (
      <Message type="info">
        {filtersActive ? "No complaints match your search." : "There are no complaints yet."}
      </Message>
    );
  } else {
    content = <ComplaintTable complaints={complaints} onDelete={setToDelete} />;
  }

  return (
    <>
      <div className="page-head">
        <h1>Complaints</h1>
        <Link to="/complaints/new" className="btn primary">Add complaint</Link>
      </div>

      {flash && <Message type="success">{flash}</Message>}
      {actionError && <Message type="error">{actionError}</Message>}

      <SearchBar
        q={q} onQ={setQ}
        status={status} onStatus={setStatus}
        categoryId={categoryId} onCategory={setCategoryId}
        categories={lookups.categories} statuses={lookups.statuses}
        filtersActive={filtersActive} onClear={clearFilters}
      />

      {hasLoaded && !error && (
        <p className="muted count" aria-live="polite">
          {loading ? "Updating…" : `${complaints.length} complaint${complaints.length === 1 ? "" : "s"}`}
        </p>
      )}

      {content}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this complaint?"
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>
          <strong>{toDelete?.complaint_title}</strong> will be permanently removed, along with
          its status history. This cannot be undone.
        </p>
      </ConfirmDialog>
    </>
  );
}
