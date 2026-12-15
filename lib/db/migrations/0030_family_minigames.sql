ALTER TABLE "families"
  ADD COLUMN IF NOT EXISTS "minigames_enabled" boolean NOT NULL DEFAULT true;
