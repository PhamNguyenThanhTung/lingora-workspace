BEGIN;

-- XP for passing a writing-practice attempt (once per learner, character and local day).
ALTER TABLE app.xp_events DROP CONSTRAINT xp_events_event_type_check;
ALTER TABLE app.xp_events ADD CONSTRAINT xp_events_event_type_check
  CHECK (event_type IN ('LESSON_COMPLETION','SRS_REVIEW','DAILY_QUEST','LEVEL_SKIP','WRITING_PRACTICE'));

COMMIT;
