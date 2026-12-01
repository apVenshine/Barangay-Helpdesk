import { Link } from "react-router-dom";
import StatusBadge from "./StatusBadge.jsx";
import { formatDate } from "../format.js";

export default function ComplaintRow({ complaint: c, onDelete }) {
  return (
    <tr>
      <td data-label="Title">
        <Link to={`/complaints/${c.complaint_id}`} className="row-title">{c.complaint_title}</Link>
      </td>
      <td data-label="Resident">{c.resident_name}</td>
      <td data-label="Category">{c.category_name}</td>
      <td data-label="Status"><StatusBadge status={c.current_status} /></td>
      <td data-label="Incident date">{formatDate(c.incident_date)}</td>
      <td data-label="Assigned to">{c.staff_name || <span className="muted">Unassigned</span>}</td>
      <td data-label="Actions" className="actions">
        <Link className="btn small" to={`/complaints/${c.complaint_id}`}>View</Link>
        <Link className="btn small" to={`/complaints/${c.complaint_id}/edit`}>Edit</Link>
        <button type="button" className="btn small danger-outline" onClick={() => onDelete(c)}>
          Delete
        </button>
      </td>
    </tr>
  );
}
