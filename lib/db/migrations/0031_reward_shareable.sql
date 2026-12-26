ALTER TABLE rewards
  ADD COLUMN IF NOT EXISTS shareable boolean NOT NULL DEFAULT true;
