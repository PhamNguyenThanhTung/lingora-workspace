-- D1a: level-skip attempts + LEVEL_COMPLETED badge + LEVEL_SKIP XP.
-- Backward compatible: the old unique index learner_achievements_learner_code_key is kept so code that
-- still uses ON CONFLICT (learner_id, achievement_code) keeps working. D1b (20261201010000) replaces it
-- with a partial index and must run only after the new code is deployed.
BEGIN;
SET LOCAL lock_timeout = '5s';

CREATE TABLE app.level_skip_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  context_id uuid NOT NULL REFERENCES app.learning_contexts(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
  from_level_id uuid NOT NULL REFERENCES app.levels(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
  to_level_id uuid NOT NULL REFERENCES app.levels(id) ON DELETE RESTRICT ON UPDATE NO ACTION,
  items jsonb NOT NULL,
  responses jsonb NOT NULL DEFAULT '{}'::jsonb,
  score_percent integer,
  passed boolean,
  counts_toward_limit boolean NOT NULL DEFAULT true,
  local_date date NOT NULL,
  started_at timestamptz NOT NULL DEFAULT now(),
  finalized_at timestamptz,
  submission_key uuid,
  curriculum_generation_at_start bigint NOT NULL,
  context_row_version_at_start bigint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT level_skip_attempts_score_check CHECK (score_percent IS NULL OR score_percent BETWEEN 0 AND 100),
  CONSTRAINT level_skip_attempts_final_check CHECK ((finalized_at IS NULL) = (passed IS NULL) AND (finalized_at IS NULL) = (score_percent IS NULL)),
  CONSTRAINT level_skip_attempts_levels_check CHECK (from_level_id <> to_level_id),
  CONSTRAINT level_skip_attempts_timestamps_check CHECK (isfinite(started_at) AND isfinite(created_at))
);
CREATE INDEX level_skip_attempts_context_started_idx ON app.level_skip_attempts (context_id, started_at DESC);
CREATE INDEX level_skip_attempts_context_date_idx ON app.level_skip_attempts (context_id, local_date);
-- At most one open attempt per context (blocks two parallel POSTs).
CREATE UNIQUE INDEX level_skip_attempts_one_open_key ON app.level_skip_attempts (context_id) WHERE finalized_at IS NULL;

REVOKE ALL ON TABLE app.level_skip_attempts FROM PUBLIC, anon, authenticated;
ALTER TABLE app.level_skip_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE app.level_skip_attempts FORCE ROW LEVEL SECURITY;

-- LEVEL_COMPLETED badge: widen the CHECK and add a unique key on source_id (old index kept for now).
ALTER TABLE app.learner_achievements DROP CONSTRAINT learner_achievements_code_check;
ALTER TABLE app.learner_achievements ADD CONSTRAINT learner_achievements_code_check
  CHECK (achievement_code IN ('FIRST_LESSON','LESSONS_10','STREAK_7','STREAK_30','WORDS_100','PERFECT_PRACTICE','LEVEL_COMPLETED'));
CREATE UNIQUE INDEX learner_achievements_learner_code_source_key
  ON app.learner_achievements (learner_id, achievement_code, source_id);

-- XP for passing a level-skip test.
ALTER TABLE app.xp_events DROP CONSTRAINT xp_events_event_type_check;
ALTER TABLE app.xp_events ADD CONSTRAINT xp_events_event_type_check
  CHECK (event_type IN ('LESSON_COMPLETION','SRS_REVIEW','DAILY_QUEST','LEVEL_SKIP'));

COMMIT;
