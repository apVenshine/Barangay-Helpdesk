# Barangay Helpdesk

Web-based complaint management for a barangay. Residents' complaints can be listed, searched, viewed, added, edited and deleted.

**Live URL:** https://barangay-helpdesk-sz91.vercel.app/
**API URL:** https://barangay-helpdesk-eg2e.vercel.app/

## Team and roles
| Member | Role |
|---|---|
| Janelle Cara V. Paraiso | Tester, Coder |
| Angel Mae C. Patoc | Tester,Coder |

## Major table: `complaint`
Full CRUD in the app. Lookups (read only): `resident`, `complaint_category`, `barangay_staff`.
_(Section 2: columns, types, rules to be filled in)_

## API routes
_(Section 4)_

## Run locally
_(Section 6)_

## Environment variables
See `server/.env.example` and `client/.env.example`.

## Changes from the Database project
Original MySQL files: `database/db_project.sql`. PostgreSQL version: `database/supabase_schema.sql`.

Conversion (MySQL to PostgreSQL):
- `AUTO_INCREMENT` to `SERIAL`; `tinyint(1)` to `BOOLEAN`; `datetime` to `TIMESTAMP`; backticks, `ENGINE` and charset removed.
- Added a CHECK on `complaint.current_status` (Submitted, Under Review, In Progress, Resolved, Closed) so the status has a fixed set of values.
- Row Level Security enabled on all tables; only the Express API connects to the database.

Data: `complaint` had 6 rows, so 12 more were added (18 total), plus 2 categories, 3 residents, 2 respondents and matching history rows. The same rows are appended to `db_project.sql` so both files match.

Earlier schema changes (already in the original project): `resident.username/password_hash`, `current_status` on complaint and service_request, `barangay_staff.is_active`, nullable `updated_by` in the history tables.

## Screenshots
<img width="1917" height="830" alt="image" src="https://github.com/user-attachments/assets/6d4a55f8-7db3-43d0-b6f8-5d26d1f259f1" />

