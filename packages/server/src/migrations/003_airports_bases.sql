-- 003_airports_bases.sql
-- Adds surface type + ownership tracking to airports, and base cost/name fields

ALTER TABLE airports
  ADD COLUMN IF NOT EXISTS surface_type TEXT NOT NULL DEFAULT 'paved'
    CHECK (surface_type IN ('paved','grass','gravel','water','helipad')),
  ADD COLUMN IF NOT EXISTS created_by_player_id UUID REFERENCES players(id) ON DELETE SET NULL;

ALTER TABLE bases
  ADD COLUMN IF NOT EXISTS display_name TEXT,
  ADD COLUMN IF NOT EXISTS purchase_price NUMERIC(12,2) NOT NULL DEFAULT 50000;
