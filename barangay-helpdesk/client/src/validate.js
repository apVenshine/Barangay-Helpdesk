// Same rules as server/src/validate.js, so the browser and the API agree (FR7).
// Returns an object { fieldName: "message" }. Empty object = valid.

export function todayInManila() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
}

function isRealDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d = new Date(text + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === text;
}

export function validateComplaintFields(values, statuses = []) {
  const errors = {};
  const title = values.complaint_title.trim();
  const description = values.complaint_description.trim();
  const location = values.incident_location.trim();

  if (!title) errors.complaint_title = "Title is required";
  else if (title.length > 150) errors.complaint_title = "Title must be 150 characters or fewer";

  if (!description) errors.complaint_description = "Description is required";
  else if (description.length > 2000)
    errors.complaint_description = "Description must be 2000 characters or fewer";

  if (!location) errors.incident_location = "Incident location is required";
  else if (location.length > 255)
    errors.incident_location = "Incident location must be 255 characters or fewer";

  if (!values.incident_date) errors.incident_date = "Incident date is required";
  else if (!isRealDate(values.incident_date)) errors.incident_date = "Incident date is not a valid date";
  else if (values.incident_date > todayInManila())
    errors.incident_date = "Incident date cannot be in the future";

  if (!values.resident_id) errors.resident_id = "Please choose a resident";
  if (!values.category_id) errors.category_id = "Please choose a category";

  if (statuses.length && !statuses.includes(values.current_status))
    errors.current_status = "Please choose a valid status";

  return errors;
}
