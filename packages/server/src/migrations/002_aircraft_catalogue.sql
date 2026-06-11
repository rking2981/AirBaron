-- 002_aircraft_catalogue.sql
-- Adds helicopter category and icao_type_code to aircraft_definitions

ALTER TABLE aircraft_definitions
  DROP CONSTRAINT IF EXISTS aircraft_definitions_category_check;

ALTER TABLE aircraft_definitions
  ADD CONSTRAINT aircraft_definitions_category_check
  CHECK (category IN ('light_ga','heavy_ga','turboprop','regional_jet','airliner','helicopter'));

ALTER TABLE aircraft_definitions
  ADD COLUMN IF NOT EXISTS icao_type_code TEXT,
  ADD COLUMN IF NOT EXISTS sim_source TEXT CHECK (sim_source IN ('msfs2020','msfs2024','both'));
