-- Allow a player to own multiple companies
ALTER TABLE companies DROP CONSTRAINT IF EXISTS companies_owner_id_key;
