import { useState } from "react";
import { Link } from "react-router-dom";
import Message from "./Message.jsx";
import { validateComplaintFields, todayInManila } from "../validate.js";
import { EMPTY_FORM } from "../format.js";

const FIELD_ORDER = [
  "complaint_title", "complaint_description", "incident_location", "incident_date",
  "resident_id", "category_id", "current_status",
];

function Field({ id, label, required, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {children}
      {error && <p className="field-error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

// Used by both the Add page and the Edit page.
// onSubmit(values) must return a promise; if it throws, the message is shown above the form.
export default function ComplaintForm({
  initialValues = EMPTY_FORM, lookups, onSubmit, submitLabel, cancelTo,
}) {
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverErrors, setServerErrors] = useState([]);
  const [saving, setSaving] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (fieldErrors[name]) setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  // props shared by every input: id, value, change handler and accessibility links
  function props(name) {
    return {
      id: name,
      name,
      value: values[name],
      onChange: handleChange,
      "aria-invalid": fieldErrors[name] ? "true" : "false",
      "aria-describedby": fieldErrors[name] ? `${name}-error` : undefined,
    };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setServerErrors([]);
    const found = validateComplaintFields(values, lookups.statuses);
    setFieldErrors(found);
    const firstBad = FIELD_ORDER.find((name) => found[name]);
    if (firstBad) {
      document.getElementById(firstBad)?.focus();
      return;
    }
    setSaving(true);
    try {
      await onSubmit(values);
    } catch (err) {
      setServerErrors(err.errors && err.errors.length ? err.errors : [err.message]);
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="form card">
      {serverErrors.length > 0 && (
        <Message type="error">
          <strong>We could not save the complaint.</strong>
          <ul>
            {serverErrors.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </Message>
      )}

      <Field id="complaint_title" label="Title" required error={fieldErrors.complaint_title}>
        <input type="text" {...props("complaint_title")} />
      </Field>

      <Field id="complaint_description" label="Description" required error={fieldErrors.complaint_description}>
        <textarea rows={4} {...props("complaint_description")} />
      </Field>

      <div className="grid-2">
        <Field id="incident_location" label="Incident location" required error={fieldErrors.incident_location}>
          <input type="text" {...props("incident_location")} />
        </Field>
        <Field id="incident_date" label="Incident date" required error={fieldErrors.incident_date}>
          <input type="date" max={todayInManila()} {...props("incident_date")} />
        </Field>
      </div>

      <div className="grid-2">
        <Field id="resident_id" label="Resident (who is filing)" required error={fieldErrors.resident_id}>
          <select {...props("resident_id")}>
            <option value="">Select a resident</option>
            {lookups.residents.map((r) => (
              <option key={r.id} value={r.id}>{r.name} (Purok {r.purok})</option>
            ))}
          </select>
        </Field>
        <Field id="category_id" label="Category" required error={fieldErrors.category_id}>
          <select {...props("category_id")}>
            <option value="">Select a category</option>
            {lookups.categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="grid-2">
        <Field id="assigned_staff_id" label="Assigned staff (optional)">
          <select {...props("assigned_staff_id")}>
            <option value="">Unassigned</option>
            {lookups.staff.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.position})</option>
            ))}
          </select>
        </Field>
        <Field id="current_status" label="Status" required error={fieldErrors.current_status}>
          <select {...props("current_status")}>
            {lookups.statuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </Field>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn primary" disabled={saving}>
          {saving ? "Saving…" : submitLabel}
        </button>
        <Link to={cancelTo} className="btn">Cancel</Link>
      </div>
    </form>
  );
}
