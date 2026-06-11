-- 006_player_name_sim_version.sql
ALTER TABLE players ADD COLUMN IF NOT EXISTS display_name TEXT NOT NULL DEFAULT '';
ALTER TABLE companies ADD COLUMN IF NOT EXISTS sim_version TEXT NOT NULL DEFAULT 'msfs2024';
