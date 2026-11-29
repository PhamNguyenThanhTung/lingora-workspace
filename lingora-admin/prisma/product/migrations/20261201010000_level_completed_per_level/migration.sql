-- D1b: run ONLY after the level-skip code (ON CONFLICT DO NOTHING without an arbiter) is deployed.
-- Makes LEVEL_COMPLETED awardable once per level; every other badge stays unique per learner.
-- Levels completed before this migration are not back-filled.
BEGIN;
SET LOCAL lock_timeout = '5s';
DROP INDEX app.learner_achievements_learner_code_key;
CREATE UNIQUE INDEX learner_achievements_learner_code_key
  ON app.learner_achievements (learner_id, achievement_code) WHERE achievement_code <> 'LEVEL_COMPLETED';
COMMIT;
