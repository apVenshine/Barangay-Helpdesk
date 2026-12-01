// Small helpers for showing and sending complaint data.

export const EMPTY_FORM = {
  complaint_title: "",
  complaint_description: "",
  incident_location: "",
  incident_date: "",
  resident_id: "",
  category_id: "",
  assigned_staff_id: "",
  current_status: "Submitted",
};

export function formatDate(text) {
  if (!text) return "—";
  const d = new Date(text.slice(0, 10) + "T00:00:00");
  if (Number.isNaN(d.getTime())) return text;
  return d.toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" });
}

export function formatDateTime(text) {
  if (!text) return "—";
  return `${formatDate(text)}, ${text.slice(11)}`;
}

// Complaint from the API -> values for the form inputs (inputs work with strings)
export function toFormValues(c) {
  return {
    complaint_title: c.complaint_title,
    complaint_description: c.complaint_description,
    incident_location: c.incident_location,
    incident_date: c.incident_date,
    resident_id: String(c.resident_id),
    category_id: String(c.category_id),
    assigned_staff_id: c.assigned_staff_id ? String(c.assigned_staff_id) : "",
    current_status: c.current_status,
  };
}

// Form values -> body for POST / PUT
export function toPayload(v) {
  return {
    complaint_title: v.complaint_title.trim(),
    complaint_description: v.complaint_description.trim(),
    incident_location: v.incident_location.trim(),
    incident_date: v.incident_date,
    resident_id: Number(v.resident_id),
    category_id: Number(v.category_id),
    assigned_staff_id: v.assigned_staff_id ? Number(v.assigned_staff_id) : null,
    current_status: v.current_status,
  };
}
