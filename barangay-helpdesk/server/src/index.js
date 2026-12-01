import express from "express";
import cors from "cors";
import "dotenv/config";
import { pool } from "./db.js";
import { validateComplaint, cleanComplaint, parseId, STATUSES } from "./validate.js";

const app = express();
app.use(express.json());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));

const VALIDATION_MESSAGE = "Please fix the highlighted fields";

// One query shape for list + detail: shows names instead of IDs (FR1).
// Dates are formatted as text so they never shift with time zones.
const COMPLAINT_SELECT = `
  SELECT c.complaint_id,
         c.resident_id,
         c.category_id,
         c.assigned_staff_id,
         c.complaint_title,
         c.complaint_description,
         c.incident_location,
         to_char(c.incident_date, 'YYYY-MM-DD')              AS incident_date,
         to_char(c.submission_date, 'YYYY-MM-DD HH24:MI')    AS submission_date,
         c.current_status,
         r.first_name || ' ' || r.last_name                  AS resident_name,
         cat.category_name,
         CASE WHEN s.staff_id IS NULL THEN NULL
              ELSE s.first_name || ' ' || s.last_name END    AS staff_name
  FROM complaint c
  JOIN resident r             ON r.resident_id = c.resident_id
  JOIN complaint_category cat ON cat.category_id = c.category_id
  LEFT JOIN barangay_staff s  ON s.staff_id = c.assigned_staff_id`;

async function findComplaint(id) {
  const { rows } = await pool.query(`${COMPLAINT_SELECT} WHERE c.complaint_id = $1`, [id]);
  return rows[0] || null;
}

// SR5: the user gets a short generic message; details only go to the server log.
function serverError(res, err, message) {
  console.error(err);
  return res.status(500).json({ error: message });
}

// A foreign key that points at a row that does not exist (PostgreSQL error 23503).
function isBadReference(err) {
  return err && err.code === "23503";
}

app.get("/", (req, res) => res.json({ ok: true, service: "Barangay Helpdesk API" }));

// ---------- Lookups (read only; used for dropdowns) ----------

app.get("/api/residents", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT resident_id AS id, first_name || ' ' || last_name AS name, purok
       FROM resident ORDER BY last_name, first_name`
    );
    res.json(rows);
  } catch (err) {
    serverError(res, err, "Could not load residents");
  }
});

app.get("/api/categories", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT category_id AS id, category_name AS name FROM complaint_category ORDER BY category_name`
    );
    res.json(rows);
  } catch (err) {
    serverError(res, err, "Could not load categories");
  }
});

// Never select password_hash or other private columns here.
app.get("/api/staff", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT staff_id AS id, first_name || ' ' || last_name AS name, position
       FROM barangay_staff WHERE is_active = TRUE ORDER BY last_name, first_name`
    );
    res.json(rows);
  } catch (err) {
    serverError(res, err, "Could not load staff");
  }
});

app.get("/api/statuses", (req, res) => res.json(STATUSES));

// ---------- Complaints (full CRUD) ----------

// List: newest first. Optional ?q=text &status=... &category_id=...
app.get("/api/complaints", async (req, res) => {
  try {
    const conditions = [];
    const values = [];

    const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
    if (q) {
      // Escape LIKE wildcards so a search for "100%" is taken literally.
      values.push("%" + q.replace(/[\\%_]/g, "\\$&") + "%");
      const p = `$${values.length}`;
      conditions.push(
        `(c.complaint_title ILIKE ${p} OR c.complaint_description ILIKE ${p}
          OR c.incident_location ILIKE ${p}
          OR (r.first_name || ' ' || r.last_name) ILIKE ${p})`
      );
    }

    if (req.query.status) {
      if (!STATUSES.includes(req.query.status))
        return res.status(400).json({ error: "Invalid status filter" });
      values.push(req.query.status);
      conditions.push(`c.current_status = $${values.length}`);
    }

    if (req.query.category_id) {
      const categoryId = parseId(req.query.category_id);
      if (!categoryId) return res.status(400).json({ error: "Invalid category filter" });
      values.push(categoryId);
      conditions.push(`c.category_id = $${values.length}`);
    }

    const where = conditions.length ? " WHERE " + conditions.join(" AND ") : "";
    const { rows } = await pool.query(
      `${COMPLAINT_SELECT}${where} ORDER BY c.submission_date DESC, c.complaint_id DESC`,
      values
    );
    res.json(rows);
  } catch (err) {
    serverError(res, err, "Could not load complaints");
  }
});

// One complaint
app.get("/api/complaints/:id", async (req, res) => {
  const id = parseId(req.params.id); // SR6
  if (!id) return res.status(404).json({ error: "Complaint not found" });
  try {
    const complaint = await findComplaint(id);
    if (!complaint) return res.status(404).json({ error: "Complaint not found" });
    res.json(complaint);
  } catch (err) {
    serverError(res, err, "Could not load the complaint");
  }
});

// Create
app.post("/api/complaints", async (req, res) => {
  const errors = validateComplaint(req.body); // SR3
  if (errors.length) return res.status(400).json({ error: VALIDATION_MESSAGE, errors });

  const d = cleanComplaint(req.body);
  try {
    const { rows } = await pool.query(
      `INSERT INTO complaint
         (resident_id, category_id, assigned_staff_id, complaint_title,
          complaint_description, incident_location, incident_date, current_status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING complaint_id`,
      [
        d.resident_id,
        d.category_id,
        d.assigned_staff_id,
        d.complaint_title,
        d.complaint_description,
        d.incident_location,
        d.incident_date,
        d.current_status,
      ]
    );
    res.status(201).json(await findComplaint(rows[0].complaint_id));
  } catch (err) {
    if (isBadReference(err))
      return res.status(400).json({
        error: VALIDATION_MESSAGE,
        errors: ["The selected resident, category, or staff member does not exist"],
      });
    serverError(res, err, "Could not save the complaint");
  }
});

// Update
app.put("/api/complaints/:id", async (req, res) => {
  const id = parseId(req.params.id); // SR6
  if (!id) return res.status(404).json({ error: "Complaint not found" });

  const errors = validateComplaint(req.body); // SR3
  if (errors.length) return res.status(400).json({ error: VALIDATION_MESSAGE, errors });

  const d = cleanComplaint(req.body);
  try {
    const result = await pool.query(
      `UPDATE complaint
       SET resident_id = $1, category_id = $2, assigned_staff_id = $3,
           complaint_title = $4, complaint_description = $5,
           incident_location = $6, incident_date = $7, current_status = $8
       WHERE complaint_id = $9
       RETURNING complaint_id`,
      [
        d.resident_id,
        d.category_id,
        d.assigned_staff_id,
        d.complaint_title,
        d.complaint_description,
        d.incident_location,
        d.incident_date,
        d.current_status,
        id,
      ]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: "Complaint not found" });
    res.json(await findComplaint(id));
  } catch (err) {
    if (isBadReference(err))
      return res.status(400).json({
        error: VALIDATION_MESSAGE,
        errors: ["The selected resident, category, or staff member does not exist"],
      });
    serverError(res, err, "Could not update the complaint");
  }
});

// Delete (its status history and respondent links are removed by ON DELETE CASCADE)
app.delete("/api/complaints/:id", async (req, res) => {
  const id = parseId(req.params.id); // SR6
  if (!id) return res.status(404).json({ error: "Complaint not found" });
  try {
    const result = await pool.query(`DELETE FROM complaint WHERE complaint_id = $1`, [id]);
    if (result.rowCount === 0) return res.status(404).json({ error: "Complaint not found" });
    res.status(204).end();
  } catch (err) {
    serverError(res, err, "Could not delete the complaint");
  }
});

// Unknown API route
app.use("/api", (req, res) => res.status(404).json({ error: "Not found" }));

// Bad JSON body or any other unexpected error (SR5: generic message only)
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed")
    return res.status(400).json({ error: "The request body is not valid JSON" });
  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
});

// Run a normal server on your laptop; on Vercel, export the app instead
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
}
export default app;