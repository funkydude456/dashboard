-- Water Management System Database Schema
-- Complete CREATE TABLE scripts for all tables

-- 1. Users table with admin role
CREATE TABLE IF NOT EXISTS "users" (
  "id" SERIAL PRIMARY KEY,
  "username" TEXT NOT NULL UNIQUE,
  "password" TEXT NOT NULL,
  "name" TEXT,
  "email" TEXT,
  "phone" TEXT,
  "role" TEXT NOT NULL DEFAULT 'user'
);

-- 2. Region table (using correct table name "region")
CREATE TABLE IF NOT EXISTS "region" (
  "region_id" SERIAL PRIMARY KEY,
  "region_name" TEXT NOT NULL,
  "total_esr_integrated" INTEGER,
  "fully_completed_esr" INTEGER,
  "partial_esr" INTEGER,
  "total_villages_integrated" INTEGER,
  "fully_completed_villages" INTEGER,
  "total_schemes_integrated" INTEGER,
  "fully_completed_schemes" INTEGER,
  "flow_meter_integrated" INTEGER,
  "rca_integrated" INTEGER,
  "pressure_transmitter_integrated" INTEGER
);

-- 3. Scheme Status table - without primary key to allow duplicate entries
CREATE TABLE IF NOT EXISTS "scheme_status" (
  "sr_no" INTEGER,
  "scheme_id" TEXT NOT NULL,
  "region" TEXT,
  "circle" TEXT,
  "division" TEXT,
  "sub_division" TEXT,
  "block" TEXT,
  "scheme_name" TEXT NOT NULL,
  "agency" TEXT,
  "number_of_village" INTEGER,
  "total_villages_integrated" INTEGER,
  "total_villages_in_scheme" INTEGER,
  "no_of_functional_village" INTEGER,
  "no_of_partial_village" INTEGER,
  "no_of_non_functional_village" INTEGER,
  "fully_completed_villages" INTEGER,
  "total_number_of_esr" INTEGER,
  "scheme_functional_status" TEXT,
  "total_esr_integrated" INTEGER,
  "no_fully_completed_esr" INTEGER,
  "balance_to_complete_esr" INTEGER,
  "flow_meters_connected" INTEGER,
  "pressure_transmitter_connected" INTEGER,
  "residual_chlorine_analyzer_connected" INTEGER,
  "fully_completion_scheme_status" TEXT,
  "mjp_commissioned" TEXT DEFAULT 'No',
  "mjp_fully_completed" TEXT DEFAULT 'In Progress',
  "dashboard_url" TEXT
);

-- 4. App State table for storing persistent application state
CREATE TABLE IF NOT EXISTS "app_state" (
  "key" TEXT PRIMARY KEY,
  "value" JSONB NOT NULL,
  "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. Water Scheme Data table for LPCD tracking
CREATE TABLE IF NOT EXISTS "water_scheme_data" (
  "region" TEXT,
  "circle" TEXT,
  "division" TEXT,
  "sub_division" TEXT,
  "block" TEXT,
  "scheme_id" VARCHAR(100),
  "scheme_name" TEXT,
  "village_name" TEXT,
  "population" INTEGER,
  "number_of_esr" INTEGER,
  "water_value_day1" DECIMAL,
  "water_value_day2" DECIMAL,
  "water_value_day3" DECIMAL,
  "water_value_day4" DECIMAL,
  "water_value_day5" DECIMAL,
  "water_value_day6" DECIMAL,
  "water_value_day7" DECIMAL,
  "lpcd_value_day1" DECIMAL,
  "lpcd_value_day2" DECIMAL,
  "lpcd_value_day3" DECIMAL,
  "lpcd_value_day4" DECIMAL,
  "lpcd_value_day5" DECIMAL,
  "lpcd_value_day6" DECIMAL,
  "lpcd_value_day7" DECIMAL,
  "water_date_day1" VARCHAR(20),
  "water_date_day2" VARCHAR(20),
  "water_date_day3" VARCHAR(20),
  "water_date_day4" VARCHAR(20),
  "water_date_day5" VARCHAR(20),
  "water_date_day6" VARCHAR(20),
  "water_date_day7" VARCHAR(20),
  "lpcd_date_day1" VARCHAR(20),
  "lpcd_date_day2" VARCHAR(20),
  "lpcd_date_day3" VARCHAR(20),
  "lpcd_date_day4" VARCHAR(20),
  "lpcd_date_day5" VARCHAR(20),
  "lpcd_date_day6" VARCHAR(20),
  "lpcd_date_day7" VARCHAR(20),
  "consistent_zero_lpcd_for_a_week" INTEGER,
  "below_55_lpcd_count" INTEGER,
  "above_55_lpcd_count" INTEGER,
  "dashboard_url" TEXT,
  PRIMARY KEY ("scheme_id", "village_name", "block")
);

-- 6. Water Scheme Data History table for permanent historical storage
CREATE TABLE IF NOT EXISTS "water_scheme_data_history" (
  "id" SERIAL PRIMARY KEY,
  "region" VARCHAR(100),
  "circle" VARCHAR(100),
  "division" VARCHAR(100),
  "sub_division" VARCHAR(100),
  "block" VARCHAR(100),
  "scheme_id" VARCHAR(100),
  "scheme_name" VARCHAR(255),
  "village_name" VARCHAR(255),
  "population" INTEGER,
  "number_of_esr" INTEGER,
  "data_date" VARCHAR(15) NOT NULL,
  "water_value" DECIMAL,
  "lpcd_value" DECIMAL,
  "uploaded_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "upload_batch_id" VARCHAR(50),
  "dashboard_url" TEXT,
  UNIQUE("scheme_id", "village_name", "block", "data_date", "uploaded_at")
);

-- 7. Chlorine Data table for ESR-level chlorine monitoring
CREATE TABLE IF NOT EXISTS "chlorine_data" (
  "region" VARCHAR(100),
  "circle" VARCHAR(100),
  "division" VARCHAR(100),
  "sub_division" VARCHAR(100),
  "block" VARCHAR(100),
  "scheme_id" VARCHAR(100),
  "scheme_name" VARCHAR(255),
  "village_name" VARCHAR(255),
  "esr_name" VARCHAR(255),
  "chlorine_value_1" DECIMAL,
  "chlorine_value_2" DECIMAL,
  "chlorine_value_3" DECIMAL,
  "chlorine_value_4" DECIMAL,
  "chlorine_value_5" DECIMAL,
  "chlorine_value_6" DECIMAL,
  "chlorine_value_7" DECIMAL,
  "chlorine_date_day_1" VARCHAR(15),
  "chlorine_date_day_2" VARCHAR(15),
  "chlorine_date_day_3" VARCHAR(15),
  "chlorine_date_day_4" VARCHAR(15),
  "chlorine_date_day_5" VARCHAR(15),
  "chlorine_date_day_6" VARCHAR(15),
  "chlorine_date_day_7" VARCHAR(15),
  "number_of_consistent_zero_value_in_chlorine" INTEGER,
  "chlorine_less_than_02_mgl" DECIMAL,
  "chlorine_between_02_05_mgl" DECIMAL,
  "chlorine_greater_than_05_mgl" DECIMAL,
  "dashboard_url" TEXT,
  PRIMARY KEY ("scheme_id", "village_name", "esr_name")
);

-- 8. Chlorine History table for permanent historical storage
CREATE TABLE IF NOT EXISTS "chlorine_history" (
  "id" SERIAL PRIMARY KEY,
  "region" VARCHAR(100),
  "circle" VARCHAR(100),
  "division" VARCHAR(100),
  "sub_division" VARCHAR(100),
  "block" VARCHAR(100),
  "scheme_id" VARCHAR(100),
  "scheme_name" VARCHAR(255),
  "village_name" VARCHAR(255),
  "esr_name" VARCHAR(255),
  "chlorine_date" VARCHAR(15) NOT NULL,
  "chlorine_value" DECIMAL,
  "uploaded_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "upload_batch_id" VARCHAR(50),
  "dashboard_url" TEXT,
  UNIQUE("scheme_id", "village_name", "esr_name", "chlorine_date", "uploaded_at")
);

-- 9. Pressure Data table
CREATE TABLE IF NOT EXISTS "pressure_data" (
  "region" TEXT,
  "circle" TEXT,
  "division" TEXT,
  "sub_division" TEXT,
  "block" TEXT,
  "scheme_id" TEXT,
  "scheme_name" TEXT,
  "village_name" TEXT,
  "esr_name" TEXT,
  "pressure_value_1" DECIMAL,
  "pressure_value_2" DECIMAL,
  "pressure_value_3" DECIMAL,
  "pressure_value_4" DECIMAL,
  "pressure_value_5" DECIMAL,
  "pressure_value_6" DECIMAL,
  "pressure_value_7" DECIMAL,
  "pressure_date_day_1" VARCHAR(15),
  "pressure_date_day_2" VARCHAR(15),
  "pressure_date_day_3" VARCHAR(15),
  "pressure_date_day_4" VARCHAR(15),
  "pressure_date_day_5" VARCHAR(15),
  "pressure_date_day_6" VARCHAR(15),
  "pressure_date_day_7" VARCHAR(15),
  "number_of_consistent_zero_value_in_pressure" INTEGER,
  "pressure_less_than_02_bar" DECIMAL,
  "pressure_between_02_07_bar" DECIMAL,
  "pressure_greater_than_07_bar" DECIMAL,
  "dashboard_url" TEXT,
  PRIMARY KEY ("scheme_id", "village_name", "esr_name")
);

-- 10. Pressure History table for permanent historical storage
CREATE TABLE IF NOT EXISTS "pressure_history" (
  "id" SERIAL PRIMARY KEY,
  "region" VARCHAR(100),
  "circle" VARCHAR(100),
  "division" VARCHAR(100),
  "sub_division" VARCHAR(100),
  "block" VARCHAR(100),
  "scheme_id" VARCHAR(100),
  "scheme_name" VARCHAR(255),
  "village_name" VARCHAR(255),
  "esr_name" VARCHAR(255),
  "pressure_date" VARCHAR(15) NOT NULL,
  "pressure_value" DECIMAL,
  "uploaded_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "upload_batch_id" VARCHAR(50),
  "dashboard_url" TEXT,
  UNIQUE("scheme_id", "village_name", "esr_name", "pressure_date", "uploaded_at")
);

-- 11. Water Consumption table for tracking water usage
CREATE TABLE IF NOT EXISTS "water_consumption" (
  "id" SERIAL PRIMARY KEY,
  "region" VARCHAR(100),
  "circle" VARCHAR(100),
  "division" VARCHAR(100),
  "sub_division" VARCHAR(100),
  "block" VARCHAR(100),
  "scheme_id" VARCHAR(100),
  "scheme_name" VARCHAR(255),
  "village_name" VARCHAR(255),
  "date" VARCHAR(15) NOT NULL,
  "consumption_value" DECIMAL,
  "uploaded_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  "upload_batch_id" VARCHAR(50),
  "dashboard_url" TEXT,
  UNIQUE("scheme_id", "village_name", "date", "uploaded_at")
);

-- 12. Report Files table for managing uploaded reports
CREATE TABLE IF NOT EXISTS "report_files" (
  "id" SERIAL PRIMARY KEY,
  "filename" TEXT NOT NULL,
  "original_name" TEXT NOT NULL,
  "file_path" TEXT NOT NULL,
  "file_size" INTEGER NOT NULL,
  "mime_type" TEXT NOT NULL,
  "uploaded_by" TEXT NOT NULL,
  "upload_type" TEXT NOT NULL,
  "status" TEXT DEFAULT 'pending',
  "error_message" TEXT,
  "uploaded_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 13. Village table for village-level data
CREATE TABLE IF NOT EXISTS "village" (
  "region" VARCHAR(100),
  "circle" VARCHAR(100),
  "division" VARCHAR(100),
  "sub_division" VARCHAR(100),
  "block" VARCHAR(100),
  "scheme_id" VARCHAR(50),
  "scheme_name" VARCHAR(255),
  "village_name" VARCHAR(255),
  "number_of_esr" INTEGER,
  "connected_esr" INTEGER,
  "not_connected_esr" INTEGER,
  "village_functional_status" VARCHAR(50),
  "no_of_fully_completion_esr" INTEGER,
  "fully_completion_village_status" VARCHAR(50)
);

-- 14. Helpdesk Tickets table
CREATE TABLE IF NOT EXISTS "helpdesk_tickets" (
  "id" SERIAL PRIMARY KEY,
  "ticket_id" VARCHAR(20) NOT NULL UNIQUE,
  "title" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "specific_issue" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "level" TEXT NOT NULL,
  "region" TEXT,
  "circle" TEXT,
  "division" TEXT,
  "subdivision" TEXT,
  "block" TEXT,
  "scheme_id" TEXT,
  "scheme_name" TEXT,
  "village_name" TEXT,
  "esr_name" TEXT,
  "priority" TEXT NOT NULL DEFAULT 'Medium',
  "status" TEXT NOT NULL DEFAULT 'Open',
  "contact_name" TEXT NOT NULL,
  "contact_phone" TEXT,
  "contact_email" TEXT NOT NULL,
  "dashboard_url" TEXT,
  "created_by" INTEGER NOT NULL,
  "attachment_path" TEXT,
  "attachment_filename" TEXT,
  "admin_comments" TEXT,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 15. Helpdesk Attachments table for multiple file uploads
CREATE TABLE IF NOT EXISTS "helpdesk_attachments" (
  "id" SERIAL PRIMARY KEY,
  "ticket_id" INTEGER NOT NULL REFERENCES "helpdesk_tickets"("id") ON DELETE CASCADE,
  "original_filename" TEXT NOT NULL,
  "stored_filename" TEXT NOT NULL,
  "file_path" TEXT NOT NULL,
  "file_size" INTEGER NOT NULL,
  "mime_type" TEXT NOT NULL,
  "uploaded_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- 16. ESR Monitoring table for real-time infrastructure status
CREATE TABLE IF NOT EXISTS "esr_monitoring" (
  "id" SERIAL PRIMARY KEY,
  "region_name" VARCHAR(100),
  "circle" VARCHAR(100),
  "division" VARCHAR(100),
  "sub_division" VARCHAR(100),
  "block" VARCHAR(100),
  "scheme_id" VARCHAR(100),
  "scheme_name" VARCHAR(255),
  "village_name" VARCHAR(255),
  "esr_name" VARCHAR(255),
  "chlorine_connected" INTEGER DEFAULT 0,
  "pressure_connected" INTEGER DEFAULT 0,
  "flow_meter_connected" INTEGER DEFAULT 0,
  "chlorine_status" VARCHAR(50),
  "pressure_status" VARCHAR(50),
  "flow_meter_status" VARCHAR(50),
  "overall_status" VARCHAR(50),
  "last_updated" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("scheme_id", "village_name", "esr_name")
);

-- 17. Communication Status table for tracking communication infrastructure
CREATE TABLE IF NOT EXISTS "communication_status" (
  "id" SERIAL PRIMARY KEY,
  "region" VARCHAR(100),
  "circle" VARCHAR(100),
  "division" VARCHAR(100),
  "sub_division" VARCHAR(100),
  "block" VARCHAR(100),
  "scheme_id" VARCHAR(100),
  "scheme_name" VARCHAR(255),
  "village_name" VARCHAR(255),
  "esr_name" VARCHAR(255),
  "chlorine_connected" VARCHAR(10),
  "pressure_connected" VARCHAR(10),
  "flow_meter_connected" VARCHAR(10),
  "chlorine_status" VARCHAR(20),
  "pressure_status" VARCHAR(20),
  "flow_meter_status" VARCHAR(20),
  "overall_status" VARCHAR(20),
  "chlorine_0h_72h" VARCHAR(20),
  "chlorine_72h" VARCHAR(20),
  "pressure_0h_72h" VARCHAR(20),
  "pressure_72h" VARCHAR(20),
  "flow_meter_0h_72h" VARCHAR(20),
  "flow_meter_72h" VARCHAR(20),
  "uploaded_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("scheme_id", "village_name", "esr_name")
);

-- 18. User Activity Logs table for tracking user actions
CREATE TABLE IF NOT EXISTS "user_activity_logs" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id"),
  "username" TEXT NOT NULL,
  "session_id" TEXT NOT NULL,
  "activity_type" TEXT NOT NULL,
  "activity_description" TEXT NOT NULL,
  "file_name" TEXT,
  "file_type" TEXT,
  "page_url" TEXT,
  "ip_address" TEXT,
  "user_agent" TEXT,
  "timestamp" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  "metadata" JSONB
);

-- 19. Population Tracking table for daily total population storage
CREATE TABLE IF NOT EXISTS "population_tracking" (
  "id" SERIAL PRIMARY KEY,
  "date" TEXT NOT NULL UNIQUE,
  "total_population" INTEGER NOT NULL,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 20. Region Population Tracking table for daily regional population storage
CREATE TABLE IF NOT EXISTS "region_population_tracking" (
  "id" SERIAL PRIMARY KEY,
  "date" TEXT NOT NULL,
  "region" TEXT NOT NULL,
  "total_population" INTEGER NOT NULL,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  UNIQUE("date", "region")
);

-- 21. MQTT Topics Last Seen table
CREATE TABLE IF NOT EXISTS "topics_last_seen" (
  "topic_id" TEXT PRIMARY KEY,
  "last_value" TEXT,
  "last_seen" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 22. MQTT Topic Configuration Form Submissions table
CREATE TABLE IF NOT EXISTS "mqtt_topic_configurations" (
  "id" SERIAL PRIMARY KEY,
  "sr_no" VARCHAR(50),
  "region" VARCHAR(100),
  "circle" VARCHAR(100),
  "division" VARCHAR(100),
  "sub_division" VARCHAR(100),
  "block" VARCHAR(100),
  "scheme_id" VARCHAR(50),
  "scheme_name" VARCHAR(255),
  "village" VARCHAR(255),
  "esr_name" VARCHAR(255),
  "parameter_name" VARCHAR(100),
  "mqtt_topic" VARCHAR(255),
  "submitted_at" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "submitted_by" VARCHAR(100)
);

CREATE TABLE IF NOT EXISTS scheme_lpcd_data_history (
  -- Primary key
  id SERIAL PRIMARY KEY,

  -- Location hierarchy
  region VARCHAR(100),
  circle VARCHAR(100),
  division VARCHAR(100),
  sub_division VARCHAR(100),
  block VARCHAR(100),

  -- Scheme identification
  scheme_id VARCHAR(100),
  scheme_name VARCHAR(255),

  -- Aggregated metrics
  total_population INTEGER,
  total_villages INTEGER,
  villages_below_55 INTEGER,
  villages_above_55 INTEGER,
  villages_zero_supply INTEGER,

  -- Single day data
  data_date VARCHAR(15) NOT NULL,
  water_value DECIMAL(20,6), -- Total water supply for the scheme
  lpcd_value DECIMAL(20,6),  -- Calculated LPCD for the scheme

  -- Upload tracking
  uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP NOT NULL,
  upload_batch_id VARCHAR(50), -- To group records from same CSV upload

  -- Additional scheme information
  dashboard_url TEXT,
  mjp_commissioned TEXT,

  -- Unique constraint to prevent duplicate entries
  UNIQUE(scheme_id, block, data_date, uploaded_at)
);

-- INDEXES FOR PERFORMANCE OPTIMIZATION

-- Indexes for chlorine_history table
CREATE INDEX IF NOT EXISTS "idx_chlorine_history_date_range" 
ON "chlorine_history" ("chlorine_date", "scheme_id", "village_name", "esr_name");

CREATE INDEX IF NOT EXISTS "idx_chlorine_history_latest" 
ON "chlorine_history" ("scheme_id", "village_name", "esr_name", "chlorine_date", "uploaded_at" DESC);

-- Indexes for pressure_history table
CREATE INDEX IF NOT EXISTS "idx_pressure_history_date_range" 
ON "pressure_history" ("pressure_date", "scheme_id", "village_name", "esr_name");

CREATE INDEX IF NOT EXISTS "idx_pressure_history_latest" 
ON "pressure_history" ("scheme_id", "village_name", "esr_name", "pressure_date", "uploaded_at" DESC);

-- Indexes for water_scheme_data_history table
CREATE INDEX IF NOT EXISTS "idx_water_scheme_history_date_range" 
ON "water_scheme_data_history" ("data_date", "scheme_id", "village_name", "block");

CREATE INDEX IF NOT EXISTS "idx_water_scheme_history_latest" 
ON "water_scheme_data_history" ("scheme_id", "village_name", "block", "data_date", "uploaded_at" DESC);

-- Indexes for village table
CREATE INDEX IF NOT EXISTS "idx_village_region" 
ON "village" ("region");

CREATE INDEX IF NOT EXISTS "idx_village_scheme_id" 
ON "village" ("scheme_id");

-- Indexes for mqtt_topic_configurations table
CREATE INDEX IF NOT EXISTS "idx_mqtt_topic_configurations_region" 
ON "mqtt_topic_configurations" ("region");

CREATE INDEX IF NOT EXISTS "idx_mqtt_topic_configurations_scheme_id" 
ON "mqtt_topic_configurations" ("scheme_id");

CREATE INDEX IF NOT EXISTS "idx_mqtt_topic_configurations_submitted_by" 
ON "mqtt_topic_configurations" ("submitted_by");

-- Indexes for helpdesk_tickets table
CREATE INDEX IF NOT EXISTS "idx_helpdesk_tickets_status" 
ON "helpdesk_tickets" ("status");

CREATE INDEX IF NOT EXISTS "idx_helpdesk_tickets_priority" 
ON "helpdesk_tickets" ("priority");

CREATE INDEX IF NOT EXISTS "idx_helpdesk_tickets_created_by" 
ON "helpdesk_tickets" ("created_by");

CREATE INDEX IF NOT EXISTS "idx_helpdesk_tickets_region" 
ON "helpdesk_tickets" ("region");

-- Indexes for user_activity_logs table
CREATE INDEX IF NOT EXISTS "idx_user_activity_logs_user_id" 
ON "user_activity_logs" ("user_id");

CREATE INDEX IF NOT EXISTS "idx_user_activity_logs_timestamp" 
ON "user_activity_logs" ("timestamp");

CREATE INDEX IF NOT EXISTS "idx_user_activity_logs_activity_type" 
ON "user_activity_logs" ("activity_type");
CREATE INDEX IF NOT EXISTS idx_scheme_lpcd_history_date_range 
ON scheme_lpcd_data_history (data_date, scheme_id, block);

-- Index for efficient latest record queries
CREATE INDEX IF NOT EXISTS idx_scheme_lpcd_history_latest 
ON scheme_lpcd_data_history (scheme_id, block, data_date, uploaded_at DESC);

-- Index for region filtering
CREATE INDEX IF NOT EXISTS idx_scheme_lpcd_history_region 
ON scheme_lpcd_data_history (region);

-- Index for scheme_id lookups
CREATE INDEX IF NOT EXISTS idx_scheme_lpcd_history_scheme_id 
ON scheme_lpcd_data_history (scheme_id);

-- Comments for table documentation
COMMENT ON TABLE scheme_lpcd_data_history IS 'Historical aggregated LPCD data at the scheme level';
COMMENT ON COLUMN scheme_lpcd_data_history.scheme_id IS 'Unique identifier for the water scheme';
COMMENT ON COLUMN scheme_lpcd_data_history.block IS 'Block name where the scheme operates';
COMMENT ON COLUMN scheme_lpcd_data_history.total_population IS 'Total population served by the scheme';
COMMENT ON COLUMN scheme_lpcd_data_history.total_villages IS 'Total number of villages in the scheme';
COMMENT ON COLUMN scheme_lpcd_data_history.villages_below_55 IS 'Number of villages with LPCD below 55';
COMMENT ON COLUMN scheme_lpcd_data_history.villages_above_55 IS 'Number of villages with LPCD above 55';
COMMENT ON COLUMN scheme_lpcd_data_history.villages_zero_supply IS 'Number of villages with zero water supply';
COMMENT ON COLUMN scheme_lpcd_data_history.data_date IS 'Date of the data in format DD-Mon (e.g., 7-Oct)';
COMMENT ON COLUMN scheme_lpcd_data_history.water_value IS 'Total water supply value for the scheme';
COMMENT ON COLUMN scheme_lpcd_data_history.lpcd_value IS 'Calculated LPCD value for the scheme';
COMMENT ON COLUMN scheme_lpcd_data_history.uploaded_at IS 'Timestamp when the record was uploaded';
COMMENT ON COLUMN scheme_lpcd_data_history.upload_batch_id IS 'Batch ID to group records from the same upload';
COMMENT ON COLUMN scheme_lpcd_data_history.dashboard_url IS 'URL to access the PI Vision dashboard for this scheme';
COMMENT ON COLUMN scheme_lpcd_data_history.mjp_commissioned IS 'MJP commissioning status (Yes/No)';
