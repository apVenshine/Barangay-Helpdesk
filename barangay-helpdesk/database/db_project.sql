-- Barangay Helpdesk: original MySQL database project (schema + sample data)
-- MySQL only. Do NOT run this in Supabase; use supabase_schema.sql there.

-- ===== PART 1: schema =====
-- Barangay Helpdesk: schema (CREATE TABLE statements)
-- Tables are ordered so every foreign key points to a table that already exists.
-- Changes from the original database project (see docs/02-crud-map.md, Schema changes):
--   resident.username/password_hash, complaint/service_request.current_status,
--   barangay_staff.is_active, and updated_by in both history tables is now nullable.

CREATE DATABASE IF NOT EXISTS `barangay_helpdesk` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `barangay_helpdesk`;

-- Lookup / parent tables -----------------------------------------------------

CREATE TABLE IF NOT EXISTS `barangay_staff` (
  `staff_id` int unsigned NOT NULL AUTO_INCREMENT,
  `first_name` varchar(50) NOT NULL,
  `last_name` varchar(50) NOT NULL,
  `position` varchar(50) NOT NULL,
  `contact_number` varchar(20) DEFAULT NULL,
  `email` varchar(100) DEFAULT NULL,
  `username` varchar(50) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` varchar(30) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`staff_id`),
  UNIQUE KEY `uq_staff_username` (`username`),
  UNIQUE KEY `uq_staff_email` (`email`),
  CONSTRAINT `chk_staff_role` CHECK (`role` in ('Admin','Staff','Secretary','Kagawad'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `complaint_category` (
  `category_id` int unsigned NOT NULL AUTO_INCREMENT,
  `category_name` varchar(100) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `uq_category_name` (`category_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `request_type` (
  `request_type_id` int unsigned NOT NULL AUTO_INCREMENT,
  `request_type_name` varchar(100) NOT NULL,
  `description` varchar(255) DEFAULT NULL,
  `processing_fee` decimal(10,2) NOT NULL DEFAULT '0.00',
  PRIMARY KEY (`request_type_id`),
  UNIQUE KEY `uq_request_type_name` (`request_type_name`),
  CONSTRAINT `chk_processing_fee` CHECK (`processing_fee` >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `resident` (
  `resident_id` int unsigned NOT NULL AUTO_INCREMENT,
  `first_name` varchar(50) NOT NULL,
  `last_name` varchar(50) NOT NULL,
  `middle_name` varchar(50) DEFAULT NULL,
  `birth_date` date NOT NULL,
  `sex` varchar(10) NOT NULL,
  `contact_number` varchar(20) NOT NULL,
  `email` varchar(100) DEFAULT NULL,
  `username` varchar(50) NOT NULL,
  `password_hash` varchar(255) NOT NULL,
  `house_number` varchar(20) DEFAULT NULL,
  `street` varchar(100) DEFAULT NULL,
  `purok` varchar(50) NOT NULL,
  `registration_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`resident_id`),
  UNIQUE KEY `uq_resident_email` (`email`),
  UNIQUE KEY `uq_resident_username` (`username`),
  CONSTRAINT `chk_resident_sex` CHECK (`sex` in ('Male','Female'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `respondent` (
  `respondent_id` int unsigned NOT NULL AUTO_INCREMENT,
  `first_name` varchar(50) NOT NULL,
  `last_name` varchar(50) NOT NULL,
  `contact_number` varchar(20) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`respondent_id`),
  UNIQUE KEY `uq_respondent_identity` (`first_name`,`last_name`,`contact_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Main tables ----------------------------------------------------------------

CREATE TABLE IF NOT EXISTS `complaint` (
  `complaint_id` int unsigned NOT NULL AUTO_INCREMENT,
  `resident_id` int unsigned NOT NULL,
  `category_id` int unsigned NOT NULL,
  `assigned_staff_id` int unsigned DEFAULT NULL,
  `complaint_title` varchar(150) NOT NULL,
  `complaint_description` text NOT NULL,
  `incident_location` varchar(255) NOT NULL,
  `incident_date` date NOT NULL,
  `submission_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `current_status` varchar(30) NOT NULL DEFAULT 'Submitted',
  PRIMARY KEY (`complaint_id`),
  UNIQUE KEY `uq_complaint_natural` (`resident_id`,`category_id`,`complaint_title`,`submission_date`),
  KEY `fk_complaint_category` (`category_id`),
  KEY `fk_complaint_staff` (`assigned_staff_id`),
  CONSTRAINT `fk_complaint_category` FOREIGN KEY (`category_id`) REFERENCES `complaint_category` (`category_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_complaint_resident` FOREIGN KEY (`resident_id`) REFERENCES `resident` (`resident_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_complaint_staff` FOREIGN KEY (`assigned_staff_id`) REFERENCES `barangay_staff` (`staff_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `service_request` (
  `request_id` int unsigned NOT NULL AUTO_INCREMENT,
  `resident_id` int unsigned NOT NULL,
  `request_type_id` int unsigned NOT NULL,
  `assigned_staff_id` int unsigned DEFAULT NULL,
  `purpose` varchar(255) NOT NULL,
  `submission_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `completion_date` datetime DEFAULT NULL,
  `current_status` varchar(30) NOT NULL DEFAULT 'Submitted',
  PRIMARY KEY (`request_id`),
  UNIQUE KEY `uq_sr_natural` (`resident_id`,`request_type_id`,`submission_date`),
  KEY `fk_sr_request_type` (`request_type_id`),
  KEY `fk_sr_staff` (`assigned_staff_id`),
  CONSTRAINT `fk_sr_request_type` FOREIGN KEY (`request_type_id`) REFERENCES `request_type` (`request_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_sr_resident` FOREIGN KEY (`resident_id`) REFERENCES `resident` (`resident_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_sr_staff` FOREIGN KEY (`assigned_staff_id`) REFERENCES `barangay_staff` (`staff_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Link and history tables ----------------------------------------------------

CREATE TABLE IF NOT EXISTS `complaint_respondent` (
  `complaint_id` int unsigned NOT NULL,
  `respondent_id` int unsigned NOT NULL,
  `involvement_description` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`complaint_id`,`respondent_id`),
  KEY `fk_cr_respondent` (`respondent_id`),
  CONSTRAINT `fk_cr_complaint` FOREIGN KEY (`complaint_id`) REFERENCES `complaint` (`complaint_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_cr_respondent` FOREIGN KEY (`respondent_id`) REFERENCES `respondent` (`respondent_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `complaint_status_history` (
  `complaint_id` int unsigned NOT NULL,
  `history_no` int unsigned NOT NULL,
  `status` varchar(30) NOT NULL,
  `remarks` text,
  `updated_by` int unsigned DEFAULT NULL COMMENT 'NULL = row 1, written by the system when the resident submits',
  `status_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`complaint_id`,`history_no`),
  KEY `fk_csh_staff` (`updated_by`),
  CONSTRAINT `fk_csh_complaint` FOREIGN KEY (`complaint_id`) REFERENCES `complaint` (`complaint_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_csh_staff` FOREIGN KEY (`updated_by`) REFERENCES `barangay_staff` (`staff_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS `request_status_history` (
  `request_id` int unsigned NOT NULL,
  `history_no` int unsigned NOT NULL,
  `status` varchar(30) NOT NULL,
  `remarks` text,
  `updated_by` int unsigned DEFAULT NULL COMMENT 'NULL = row 1, written by the system when the resident submits',
  `status_date` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`request_id`,`history_no`),
  KEY `fk_rsh_staff` (`updated_by`),
  CONSTRAINT `fk_rsh_request` FOREIGN KEY (`request_id`) REFERENCES `service_request` (`request_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_rsh_staff` FOREIGN KEY (`updated_by`) REFERENCES `barangay_staff` (`staff_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ===== PART 2: original sample data =====
-- Barangay Helpdesk: sample data (INSERT statements)
-- Run schema.sql first. Rows are ordered parent tables first.


INSERT INTO `barangay_staff` (`staff_id`, `first_name`, `last_name`, `position`, `contact_number`, `email`, `username`, `password_hash`, `role`, `is_active`) VALUES
	(1, 'Pedro', 'Santos', 'Secretary', '09270000001', 'pedro@email.com', 'pedro_s', 'hash001', 'Staff', 1),
	(2, 'Jose', 'Garcia', 'Kagawad', '09270000002', 'jose@email.com', 'jose_g', 'hash002', 'Staff', 1),
	(3, 'Elena', 'Ramos', 'Barangay Captain', '09270000003', 'elena@email.com', 'elena_r', 'hash003', 'Admin', 1);

INSERT INTO `complaint_category` (`category_id`, `category_name`, `description`) VALUES
	(1, 'Noise Complaint', 'Excessive noise complaints'),
	(2, 'Property Dispute', 'Boundary and property concerns'),
	(3, 'Peace and Order', 'Public disturbance concerns');

INSERT INTO `request_type` (`request_type_id`, `request_type_name`, `description`, `processing_fee`) VALUES
	(1, 'Barangay Clearance', 'Clearance document', 50.00),
	(2, 'Certificate of Residency', 'Residency certification', 30.00),
	(3, 'Certificate of Indigency', 'Indigency certification', 0.00);

INSERT INTO `resident` (`resident_id`, `first_name`, `last_name`, `middle_name`, `birth_date`, `sex`, `contact_number`, `email`, `username`, `password_hash`, `house_number`, `street`, `purok`, `registration_date`) VALUES
	(1, 'Juan', 'Dela Cruz', 'Santos', '1995-05-10', 'Male', '09171234567', 'juan@email.com', 'juan_dc', 'hash101', '12', 'Mabini', '1', '2026-03-01 08:00:00'),
	(2, 'Maria', 'Santos', 'Reyes', '1998-08-15', 'Female', '09181234567', 'maria@email.com', 'maria_s', 'hash102', '15', 'Rizal', '2', '2026-03-02 08:00:00'),
	(3, 'Ana', 'Reyes', 'Cruz', '2000-03-20', 'Female', '09191234567', 'ana@email.com', 'ana_r', 'hash103', '18', 'Bonifacio', '3', '2026-03-03 08:00:00'),
	(4, 'Rosa', 'Garcia', 'Lopez', '1989-11-02', 'Female', '09201234567', 'rosa@email.com', 'rosa_g', 'hash104', '21', 'Luna', '1', '2026-03-04 08:00:00'),
	(5, 'Miguel', 'Torres', 'Dela Cruz', '1992-01-25', 'Male', '09211234567', 'miguel@email.com', 'miguel_t', 'hash105', '7', 'Del Pilar', '2', '2026-03-05 08:00:00');

INSERT INTO `respondent` (`respondent_id`, `first_name`, `last_name`, `contact_number`, `address`) VALUES
	(1, 'Mark', 'Reyes', '09170000001', 'Purok 1'),
	(2, 'Ana', 'Cruz', '09170000002', 'Purok 2'),
	(3, 'Carlo', 'Lim', '09170000003', 'Purok 3'),
	(4, 'Ben', 'Flores', '09170000004', 'Purok 4'),
	(5, 'Nina', 'Ramos', '09170000005', 'Purok 1');

-- Complaint 6 is unassigned and has no respondent (both are optional).
INSERT INTO `complaint` (`complaint_id`, `resident_id`, `category_id`, `assigned_staff_id`, `complaint_title`, `complaint_description`, `incident_location`, `incident_date`, `submission_date`, `current_status`) VALUES
	(1, 1, 1, 1, 'Noise Complaint', 'Excessive noise', 'Purok 1', '2026-03-10', '2026-03-15 09:00:00', 'Under Review'),
	(2, 2, 2, 2, 'Property Dispute', 'Boundary dispute', 'Purok 2', '2026-03-12', '2026-03-16 09:00:00', 'In Progress'),
	(3, 1, 3, 1, 'Disturbance', 'Public disturbance', 'Purok 1', '2026-03-17', '2026-03-18 09:00:00', 'Submitted'),
	(4, 4, 1, 2, 'Loud karaoke at night', 'Loud karaoke past 10 PM every weekend', 'Purok 1', '2026-03-19', '2026-03-20 08:30:00', 'Under Review'),
	(5, 5, 2, 1, 'Fence on the boundary', 'Neighbor built a fence over the property line', 'Purok 2', '2026-03-18', '2026-03-20 10:00:00', 'In Progress'),
	(6, 3, 3, NULL, 'Disturbance near the court', 'Shouting and fighting near the basketball court', 'Purok 3', '2026-03-21', '2026-03-22 09:00:00', 'Submitted');

INSERT INTO `service_request` (`request_id`, `resident_id`, `request_type_id`, `assigned_staff_id`, `purpose`, `submission_date`, `completion_date`, `current_status`) VALUES
	(1, 1, 1, 1, 'Employment', '2026-03-15 09:30:00', NULL, 'Processing'),
	(2, 2, 2, 2, 'School Requirement', '2026-03-16 09:30:00', '2026-03-18 15:00:00', 'Completed'),
	(3, 3, 3, 1, 'Medical Assistance', '2026-03-18 09:30:00', NULL, 'Submitted'),
	(4, 4, 1, 1, 'Job application', '2026-03-19 10:00:00', NULL, 'Processing'),
	(5, 5, 2, 2, 'Bank requirement', '2026-03-20 09:00:00', '2026-03-21 14:00:00', 'Completed'),
	(6, 2, 3, NULL, 'Scholarship application', '2026-03-21 09:15:00', NULL, 'Submitted');

INSERT INTO `complaint_respondent` (`complaint_id`, `respondent_id`, `involvement_description`) VALUES
	(1, 1, 'Primary respondent'),
	(1, 2, 'Witness/respondent'),
	(2, 3, 'Property dispute respondent'),
	(3, 4, 'Disturbance respondent'),
	(4, 5, 'Primary respondent'),
	(5, 3, 'Fence owner');

-- updated_by is NULL for history row 1: the system writes it when the resident submits.
INSERT INTO `complaint_status_history` (`complaint_id`, `history_no`, `status`, `remarks`, `updated_by`, `status_date`) VALUES
	(1, 1, 'Submitted', 'Complaint received', NULL, '2026-03-15 09:00:00'),
	(1, 2, 'Under Review', 'Reviewing complaint', 1, '2026-03-16 10:00:00'),
	(2, 1, 'Submitted', 'Complaint received', NULL, '2026-03-16 09:00:00'),
	(2, 2, 'In Progress', 'Investigation started', 2, '2026-03-17 10:00:00'),
	(3, 1, 'Submitted', 'Complaint received', NULL, '2026-03-18 09:00:00'),
	(4, 1, 'Submitted', 'Complaint received', NULL, '2026-03-20 08:30:00'),
	(4, 2, 'Under Review', 'Reviewing complaint', 2, '2026-03-21 09:00:00'),
	(5, 1, 'Submitted', 'Complaint received', NULL, '2026-03-20 10:00:00'),
	(5, 2, 'Under Review', 'Assigned for review', 1, '2026-03-20 14:00:00'),
	(5, 3, 'In Progress', 'Mediation scheduled', 1, '2026-03-21 10:00:00'),
	(6, 1, 'Submitted', 'Complaint received', NULL, '2026-03-22 09:00:00');

INSERT INTO `request_status_history` (`request_id`, `history_no`, `status`, `remarks`, `updated_by`, `status_date`) VALUES
	(1, 1, 'Submitted', 'Request received', NULL, '2026-03-15 09:30:00'),
	(1, 2, 'Processing', 'Preparing document', 1, '2026-03-16 10:30:00'),
	(2, 1, 'Submitted', 'Request received', NULL, '2026-03-16 09:30:00'),
	(2, 2, 'Completed', 'Document released', 2, '2026-03-18 15:00:00'),
	(3, 1, 'Submitted', 'Request received', NULL, '2026-03-18 09:30:00'),
	(4, 1, 'Submitted', 'Request received', NULL, '2026-03-19 10:00:00'),
	(4, 2, 'Processing', 'Preparing document', 1, '2026-03-20 09:00:00'),
	(5, 1, 'Submitted', 'Request received', NULL, '2026-03-20 09:00:00'),
	(5, 2, 'Completed', 'Document released', 2, '2026-03-21 14:00:00'),
	(6, 1, 'Submitted', 'Request received', NULL, '2026-03-21 09:15:00');

-- ===== PART 3: extra rows added for the web app (so complaint has 18 rows) =====
INSERT INTO `complaint_category` (`category_id`, `category_name`, `description`) VALUES
	(4, 'Environmental Concern', 'Garbage, drainage, and pollution concerns'),
	(5, 'Public Infrastructure', 'Streetlights, roads, and water supply concerns');

INSERT INTO `resident` (`resident_id`, `first_name`, `last_name`, `middle_name`, `birth_date`, `sex`, `contact_number`, `email`, `username`, `password_hash`, `house_number`, `street`, `purok`, `registration_date`) VALUES
	(6, 'Teresa', 'Navarro', 'Gomez', '1982-12-02', 'Female', '09221234567', 'teresa@email.com', 'teresa_n', 'hash106', '31', 'Rizal', '5', '2026-03-06 08:00:00'),
	(7, 'Roberto', 'Pascual', 'Diaz', '1975-06-11', 'Male', '09231234567', 'roberto@email.com', 'roberto_p', 'hash107', '90', 'Luna', '3', '2026-03-07 08:00:00'),
	(8, 'Lourdes', 'Aguilar', 'Mercado', '1988-04-17', 'Female', '09241234567', 'lourdes@email.com', 'lourdes_a', 'hash108', '14', 'Bonifacio', '4', '2026-03-08 08:00:00');

INSERT INTO `respondent` (`respondent_id`, `first_name`, `last_name`, `contact_number`, `address`) VALUES
	(6, 'Eduardo', 'Domingo', '09170000006', 'Purok 5'),
	(7, 'Grace', 'Ocampo', '09170000007', 'Purok 1');

INSERT INTO `complaint` (`complaint_id`, `resident_id`, `category_id`, `assigned_staff_id`, `complaint_title`, `complaint_description`, `incident_location`, `incident_date`, `submission_date`, `current_status`) VALUES
	(7, 6, 4, 2, 'Garbage piling at street corner', 'Uncollected garbage has been piling up for a week and is attracting stray dogs', 'Rizal Street, Purok 5', '2026-03-23', '2026-03-24 09:00:00', 'In Progress'),
	(8, 7, 4, 1, 'Clogged drainage canal', 'The canal beside our house is clogged and floods the street when it rains', 'Luna Street, Purok 3', '2026-03-25', '2026-03-26 10:30:00', 'Under Review'),
	(9, 8, 5, NULL, 'Broken streetlight', 'The streetlight near the corner has not worked for two weeks', 'Bonifacio Street, Purok 4', '2026-03-27', '2026-03-28 19:45:00', 'Submitted'),
	(10, 2, 5, 3, 'Pothole on main road', 'A large pothole near the chapel has caused two motorcycle accidents', 'Rizal Street, Purok 2', '2026-03-29', '2026-03-30 16:30:00', 'In Progress'),
	(11, 3, 1, 2, 'Construction noise at dawn', 'Workers start hammering at 5 AM every day', 'Bonifacio Street, Purok 3', '2026-03-30', '2026-03-31 07:10:00', 'Resolved'),
	(12, 5, 3, 1, 'Fight between neighbors', 'Two neighbors fought over a parking space; tanod help requested', 'Del Pilar Street, Purok 2', '2026-04-02', '2026-04-02 20:15:00', 'Resolved'),
	(13, 1, 2, 3, 'Disputed lot boundary markers', 'Boundary markers were moved without notice after the survey', 'Mabini Street, Purok 1', '2026-04-03', '2026-04-04 13:25:00', 'Closed'),
	(14, 4, 4, NULL, 'Burning of trash', 'A neighbor burns plastic waste every afternoon and the smoke enters our home', 'Luna Street, Purok 1', '2026-04-06', '2026-04-07 10:05:00', 'Submitted'),
	(15, 6, 1, 1, 'Barking dogs all night', 'Several dogs left outside bark through the night and keep the family awake', 'Rizal Street, Purok 5', '2026-04-08', '2026-04-09 07:50:00', 'Under Review'),
	(16, 7, 3, 2, 'Suspicious persons at vacant lot', 'Unknown persons are seen at the vacant lot at night; residents feel unsafe', 'Luna Street, Purok 3', '2026-04-10', '2026-04-11 12:10:00', 'Under Review'),
	(17, 8, 4, NULL, 'Stagnant water breeding mosquitoes', 'Stagnant water in an abandoned lot is breeding mosquitoes', 'Bonifacio Street, Purok 4', '2026-04-12', '2026-04-13 15:45:00', 'Submitted'),
	(18, 2, 1, 3, 'Videoke during a wake', 'Videoke continued until late at night during a wake', 'Rizal Street, Purok 2', '2026-04-14', '2026-04-15 08:20:00', 'Closed');

INSERT INTO `complaint_respondent` (`complaint_id`, `respondent_id`, `involvement_description`) VALUES
	(12, 6, 'Primary respondent'),
	(13, 7, 'Moved the markers'),
	(15, 3, 'Dog owner'),
	(16, 4, 'Reported person'),
	(18, 5, 'Primary respondent');

INSERT INTO `complaint_status_history` (`complaint_id`, `history_no`, `status`, `remarks`, `updated_by`, `status_date`) VALUES
	(7, 1, 'Submitted', 'Complaint received', NULL, '2026-03-24 09:00:00'),
	(7, 2, 'Under Review', 'Reviewing complaint', 2, '2026-03-25 10:00:00'),
	(7, 3, 'In Progress', 'Action started', 2, '2026-03-26 10:00:00'),
	(8, 1, 'Submitted', 'Complaint received', NULL, '2026-03-26 10:30:00'),
	(8, 2, 'Under Review', 'Reviewing complaint', 1, '2026-03-27 10:00:00'),
	(9, 1, 'Submitted', 'Complaint received', NULL, '2026-03-28 19:45:00'),
	(10, 1, 'Submitted', 'Complaint received', NULL, '2026-03-30 16:30:00'),
	(10, 2, 'Under Review', 'Reviewing complaint', 3, '2026-03-31 10:00:00'),
	(10, 3, 'In Progress', 'Action started', 3, '2026-04-01 10:00:00'),
	(11, 1, 'Submitted', 'Complaint received', NULL, '2026-03-31 07:10:00'),
	(11, 2, 'Under Review', 'Reviewing complaint', 2, '2026-04-01 10:00:00'),
	(11, 3, 'In Progress', 'Action started', 2, '2026-04-02 10:00:00'),
	(11, 4, 'Resolved', 'Concern resolved', 2, '2026-04-03 10:00:00'),
	(12, 1, 'Submitted', 'Complaint received', NULL, '2026-04-02 20:15:00'),
	(12, 2, 'Under Review', 'Reviewing complaint', 1, '2026-04-03 10:00:00'),
	(12, 3, 'In Progress', 'Action started', 1, '2026-04-04 10:00:00'),
	(12, 4, 'Resolved', 'Concern resolved', 1, '2026-04-05 10:00:00'),
	(13, 1, 'Submitted', 'Complaint received', NULL, '2026-04-04 13:25:00'),
	(13, 2, 'Under Review', 'Reviewing complaint', 3, '2026-04-05 10:00:00'),
	(13, 3, 'In Progress', 'Action started', 3, '2026-04-06 10:00:00'),
	(13, 4, 'Resolved', 'Concern resolved', 3, '2026-04-07 10:00:00'),
	(13, 5, 'Closed', 'Case closed', 3, '2026-04-08 10:00:00'),
	(14, 1, 'Submitted', 'Complaint received', NULL, '2026-04-07 10:05:00'),
	(15, 1, 'Submitted', 'Complaint received', NULL, '2026-04-09 07:50:00'),
	(15, 2, 'Under Review', 'Reviewing complaint', 1, '2026-04-10 10:00:00'),
	(16, 1, 'Submitted', 'Complaint received', NULL, '2026-04-11 12:10:00'),
	(16, 2, 'Under Review', 'Reviewing complaint', 2, '2026-04-12 10:00:00'),
	(17, 1, 'Submitted', 'Complaint received', NULL, '2026-04-13 15:45:00'),
	(18, 1, 'Submitted', 'Complaint received', NULL, '2026-04-15 08:20:00'),
	(18, 2, 'Under Review', 'Reviewing complaint', 3, '2026-04-16 10:00:00'),
	(18, 3, 'In Progress', 'Action started', 3, '2026-04-17 10:00:00'),
	(18, 4, 'Resolved', 'Concern resolved', 3, '2026-04-18 10:00:00'),
	(18, 5, 'Closed', 'Case closed', 3, '2026-04-19 10:00:00');

