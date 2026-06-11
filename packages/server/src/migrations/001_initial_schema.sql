-- 001_initial_schema.sql
-- Core tables for Phase 1 and Phase 2

-- Players
CREATE TABLE IF NOT EXISTS players (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_id          TEXT UNIQUE NOT NULL,       -- Auth0 sub
  email            TEXT UNIQUE NOT NULL,
  username         TEXT UNIQUE NOT NULL,
  personal_balance NUMERIC(15,2) NOT NULL DEFAULT 0.00,
  current_airport_icao TEXT,
  last_seen_at     TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Companies
CREATE TABLE IF NOT EXISTS companies (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id    UUID NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  name        TEXT UNIQUE NOT NULL,
  balance     NUMERIC(15,2) NOT NULL DEFAULT 500000.00,
  reputation  INTEGER NOT NULL DEFAULT 50 CHECK (reputation BETWEEN 0 AND 100),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Airports
CREATE TABLE IF NOT EXISTS airports (
  icao                   TEXT PRIMARY KEY,
  name                   TEXT NOT NULL,
  city                   TEXT NOT NULL,
  country                TEXT NOT NULL,
  latitude               DOUBLE PRECISION NOT NULL,
  longitude              DOUBLE PRECISION NOT NULL,
  elevation_ft           INTEGER NOT NULL DEFAULT 0,
  longest_runway_length_m INTEGER NOT NULL DEFAULT 0,
  is_custom              BOOLEAN NOT NULL DEFAULT FALSE
);

-- Aircraft definitions (master catalogue)
CREATE TABLE IF NOT EXISTS aircraft_definitions (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  manufacturer          TEXT NOT NULL,
  model                 TEXT NOT NULL,
  category              TEXT NOT NULL CHECK (category IN ('light_ga','heavy_ga','turboprop','regional_jet','airliner')),
  passenger_capacity    INTEGER NOT NULL DEFAULT 0,
  cargo_capacity_kg     NUMERIC(10,2) NOT NULL DEFAULT 0,
  fuel_burn_kg_per_hour NUMERIC(8,2) NOT NULL,
  range_km              INTEGER NOT NULL,
  min_runway_length_m   INTEGER NOT NULL,
  cruise_speed_kts      INTEGER NOT NULL,
  new_price             NUMERIC(15,2) NOT NULL,
  UNIQUE(manufacturer, model)
);

-- Player/company aircraft fleet
CREATE TABLE IF NOT EXISTS aircraft (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  definition_id         UUID NOT NULL REFERENCES aircraft_definitions(id),
  owner_id              UUID NOT NULL REFERENCES players(id),
  company_id            UUID REFERENCES companies(id),
  registration_number   TEXT UNIQUE NOT NULL,
  name                  TEXT,
  current_airport_icao  TEXT NOT NULL REFERENCES airports(icao),
  condition_percent     INTEGER NOT NULL DEFAULT 100 CHECK (condition_percent BETWEEN 0 AND 100),
  is_personal           BOOLEAN NOT NULL DEFAULT FALSE,
  leased_to_company_rate NUMERIC(10,2),
  purchased_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Type ratings (player and AI pilot qualifications)
CREATE TABLE IF NOT EXISTS type_ratings (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  holder_type   TEXT NOT NULL CHECK (holder_type IN ('player','ai_pilot')),
  holder_id     UUID NOT NULL,
  definition_id UUID NOT NULL REFERENCES aircraft_definitions(id),
  earned_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(holder_type, holder_id, definition_id)
);

-- Bases
CREATE TABLE IF NOT EXISTS bases (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  airport_icao    TEXT NOT NULL REFERENCES airports(icao),
  has_fuel_depot  BOOLEAN NOT NULL DEFAULT FALSE,
  fuel_stored_kg  NUMERIC(12,2) NOT NULL DEFAULT 0,
  storage_capacity_kg NUMERIC(12,2) NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(company_id, airport_icao)
);

-- AI pilots
CREATE TABLE IF NOT EXISTS ai_pilots (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  rank        INTEGER NOT NULL DEFAULT 1 CHECK (rank BETWEEN 1 AND 10),
  skill_points_available INTEGER NOT NULL DEFAULT 0,
  hired_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- AI pilot skills
CREATE TABLE IF NOT EXISTS ai_pilot_skills (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ai_pilot_id UUID NOT NULL REFERENCES ai_pilots(id) ON DELETE CASCADE,
  track       TEXT NOT NULL CHECK (track IN ('cargo','performance','operations','safety','management')),
  skill_name  TEXT NOT NULL,
  points_invested INTEGER NOT NULL DEFAULT 0,
  UNIQUE(ai_pilot_id, skill_name)
);

-- Jobs
CREATE TABLE IF NOT EXISTS jobs (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type                    TEXT NOT NULL CHECK (type IN ('cargo','passenger','mission','humanitarian','charter','recon')),
  status                  TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available','accepted','in_progress','completed','expired','failed')),
  origin_icao             TEXT NOT NULL REFERENCES airports(icao),
  destination_icao        TEXT NOT NULL REFERENCES airports(icao),
  payout_cash             NUMERIC(12,2) NOT NULL DEFAULT 0,
  payout_reputation       INTEGER NOT NULL DEFAULT 0,
  weight_kg               NUMERIC(10,2),
  passenger_count         INTEGER,
  expires_at              TIMESTAMPTZ,
  accepted_by_company_id  UUID REFERENCES companies(id),
  accepted_by_player_id   UUID REFERENCES players(id),
  assigned_aircraft_id    UUID REFERENCES aircraft(id),
  assigned_ai_pilot_id    UUID REFERENCES ai_pilots(id),
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at            TIMESTAMPTZ
);

-- Financial ledger
CREATE TABLE IF NOT EXISTS ledger_entries (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  UUID REFERENCES companies(id),
  player_id   UUID REFERENCES players(id),
  type        TEXT NOT NULL,   -- 'fuel', 'landing_fee', 'job_income', 'loan', 'transfer', 'insurance', etc.
  amount      NUMERIC(15,2) NOT NULL,  -- positive = credit, negative = debit
  description TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Loans
CREATE TABLE IF NOT EXISTS loans (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  principal       NUMERIC(15,2) NOT NULL,
  balance_owing   NUMERIC(15,2) NOT NULL,
  interest_rate   NUMERIC(5,4) NOT NULL,  -- e.g. 0.0750 = 7.5%
  repayment_per_period NUMERIC(12,2) NOT NULL,
  next_due_at     TIMESTAMPTZ NOT NULL,
  settled_at      TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Insurance policies
CREATE TABLE IF NOT EXISTS insurance_policies (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id      UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  coverage_type   TEXT NOT NULL CHECK (coverage_type IN ('fleet','cargo','liability')),
  premium_per_period NUMERIC(10,2) NOT NULL,
  next_due_at     TIMESTAMPTZ NOT NULL,
  active          BOOLEAN NOT NULL DEFAULT TRUE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for common query patterns
CREATE INDEX IF NOT EXISTS idx_jobs_status       ON jobs(status);
CREATE INDEX IF NOT EXISTS idx_jobs_origin       ON jobs(origin_icao);
CREATE INDEX IF NOT EXISTS idx_jobs_company      ON jobs(accepted_by_company_id);
CREATE INDEX IF NOT EXISTS idx_aircraft_company  ON aircraft(company_id);
CREATE INDEX IF NOT EXISTS idx_aircraft_owner    ON aircraft(owner_id);
CREATE INDEX IF NOT EXISTS idx_ledger_company    ON ledger_entries(company_id);
CREATE INDEX IF NOT EXISTS idx_ledger_player     ON ledger_entries(player_id);
CREATE INDEX IF NOT EXISTS idx_ai_pilots_company ON ai_pilots(company_id);
