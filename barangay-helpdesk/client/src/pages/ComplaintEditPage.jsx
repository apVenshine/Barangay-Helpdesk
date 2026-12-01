import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getComplaint, updateComplaint } from "../api.js";
import { toFormValues, toPayload } from "../format.js";
import useLookups from "../useLookups.js";
import ComplaintForm from "../components/ComplaintForm.jsx";
import Message from "../components/Message.jsx";

export default function ComplaintEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const lookups = useLookups();
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null); // { status, message }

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

  async function handleSubmit(values) {
    const updated = await updateComplaint(id, toPayload(values));
    navigate("/", { state: { message: `Complaint "${updated.complaint_title}" was updated.` } });
  }

  if (loading || lookups.loading) return <p className="muted" role="status">Loading…</p>;

  if (error && error.status === 404) {
    return (
      <div className="card center">
        <h1>Complaint not found</h1>
        <p>This complaint may have been deleted, or the link is wrong.</p>
        <Link to="/" className="btn primary">Back to complaints</Link>
      </div>
    );
  }
  if (error || lookups.error) {
    return (
      <>
        <Message type="error">{(error && error.message) || lookups.error}</Message>
        <Link to="/" className="btn">Back to complaints</Link>
      </>
    );
  }

  return (
    <>
      <h1>Edit complaint #{complaint.complaint_id}</h1>
      <ComplaintForm
        initialValues={toFormValues(complaint)}
        lookups={lookups}
        onSubmit={handleSubmit}
        submitLabel="Save changes"
        cancelTo={`/complaints/${complaint.complaint_id}`}
      />
    </>
  );
}
