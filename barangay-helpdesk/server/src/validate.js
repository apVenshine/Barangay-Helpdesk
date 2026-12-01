// Validation rules for a complaint. The React form uses the same rules (FR7).
// Every rule here runs on the server for POST and PUT (SR3).

export const STATUSES = ["Submitted", "Under Review", "In Progress", "Resolved", "Closed"];

const MAX_TITLE = 150;
const MAX_LOCATION = 255;
const MAX_DESCRIPTION = 2000;
const MAX_INT = 2147483647; // PostgreSQL INT limit

// SR6: the ID must be a positive whole number before it goes anywhere near SQL.
// Returns the number, or null when it is not valid.
export function parseId(value) {
  const text = String(value);
  if (!/^[1-9]\d*$/.test(text)) return null;
  const n = Number(text);
  return n <= MAX_INT ? n : null;
}

// Today's date in the Philippines (YYYY-MM-DD), so "not in the future" is correct at any hour.
function todayInManila() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}

// True only for real calendar dates written as YYYY-MM-DD (rejects 2026-02-31).
function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d = new Date(text + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

function asText(value) {
  return typeof value === "string" ? value.trim() : "";
}

function isBlank(value) {
  return value === undefined || value === null || value === "";
}

// Returns an array of short, user-friendly messages. Empty array = valid.
export function validateComplaint(body) {
  const b = body && typeof body === "object" ? body : {};
  const errors = [];

  const title = asText(b.complaint_title);
  if (!title) errors.push("Title is required");
  else if (title.length > MAX_TITLE) errors.push(`Title must be ${MAX_TITLE} characters or fewer`);

  const description = asText(b.complaint_description);
  if (!description) errors.push("Description is required");
  else if (description.length > MAX_DESCRIPTION)
    errors.push(`Description must be ${MAX_DESCRIPTION} characters or fewer`);

  const location = asText(b.incident_location);
  if (!location) errors.push("Incident location is required");
  else if (location.length > MAX_LOCATION)
    errors.push(`Incident location must be ${MAX_LOCATION} characters or fewer`);

  const date = asText(b.incident_date);
  if (!date) errors.push("Incident date is required");
  else if (!isRealDate(date)) errors.push("Incident date is not a valid date");
  else if (date > todayInManila()) errors.push("Incident date cannot be in the future");

  if (isBlank(b.resident_id)) errors.push("Resident is required");
  else if (!parseId(b.resident_id)) errors.push("Resident is not valid");

  if (isBlank(b.category_id)) errors.push("Category is required");
  else if (!parseId(b.category_id)) errors.push("Category is not valid");

  // Assigned staff is optional (a complaint may be unassigned).
  if (!isBlank(b.assigned_staff_id) && !parseId(b.assigned_staff_id))
    errors.push("Assigned staff is not valid");

  // Status is optional on create (defaults to Submitted) but must be allowed when sent.
  if (!isBlank(b.current_status) && !STATUSES.includes(b.current_status))
    errors.push("Status must be one of: " + STATUSES.join(", "));

  return errors;
}

// Call only after validateComplaint returned no errors.
export function cleanComplaint(body) {
  return {
    resident_id: parseId(body.resident_id),
    category_id: parseId(body.category_id),
    assigned_staff_id: isBlank(body.assigned_staff_id) ? null : parseId(body.assigned_staff_id),
    complaint_title: asText(body.complaint_title),
    complaint_description: asText(body.complaint_description),
    incident_location: asText(body.incident_location),
    incident_date: asText(body.incident_date),
    current_status: isBlank(body.current_status) ? "Submitted" : body.current_status,
  };
}