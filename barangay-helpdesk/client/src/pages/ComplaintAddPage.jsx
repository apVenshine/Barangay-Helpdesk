import { useNavigate } from "react-router-dom";
import { createComplaint } from "../api.js";
import { toPayload } from "../format.js";
import useLookups from "../useLookups.js";
import ComplaintForm from "../components/ComplaintForm.jsx";
import Message from "../components/Message.jsx";

export default function ComplaintAddPage() {
  const navigate = useNavigate();
  const lookups = useLookups();

  async function handleSubmit(values) {
    const created = await createComplaint(toPayload(values));
    navigate("/", { state: { message: `Complaint "${created.complaint_title}" was added.` } });
  }

  return (
    <>
      <h1>Add complaint</h1>
      {lookups.loading && <p className="muted" role="status">Loading form…</p>}
      {lookups.error && <Message type="error">{lookups.error}</Message>}
      {!lookups.loading && !lookups.error && (
        <ComplaintForm lookups={lookups} onSubmit={handleSubmit} submitLabel="Save complaint" cancelTo="/" />
      )}
    </>
  );
}
