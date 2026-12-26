-- PrepWise Supabase Schema Migration
-- Run this in your Supabase Dashboard -> SQL Editor

-- 1. practice_records: add coding/written/track/status metadata
ALTER TABLE public.practice_records
  ADD COLUMN IF NOT EXISTS status text DEFAULT 'attempted',
  ADD COLUMN IF NOT EXISTS track text,
  ADD COLUMN IF NOT EXISTS verdict text,
  ADD COLUMN IF NOT EXISTS language text,
  ADD COLUMN IF NOT EXISTS code text,
  ADD COLUMN IF NOT EXISTS passed_tests integer,
  ADD COLUMN IF NOT EXISTS total_tests integer,
  ADD COLUMN IF NOT EXISTS score_percent integer;

CREATE INDEX IF NOT EXISTS idx_practice_records_user_id
  ON public.practice_records (user_id);
CREATE INDEX IF NOT EXISTS idx_practice_records_user_question
  ON public.practice_records (user_id, question_id);
CREATE INDEX IF NOT EXISTS idx_practice_records_user_topic
  ON public.practice_records (user_id, topic);

-- 2. activity_logs: add count, structured events jsonb, updated_at, and unique (user_id, date)
ALTER TABLE public.activity_logs
  ADD COLUMN IF NOT EXISTS count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS events jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

CREATE UNIQUE INDEX IF NOT EXISTS idx_activity_logs_user_date
  ON public.activity_logs (user_id, date);

-- 3. test_results: add scheduled mock test metadata & type_breakdown
ALTER TABLE public.test_results
  ADD COLUMN IF NOT EXISTS mock_test_id text,
  ADD COLUMN IF NOT EXISTS week integer,
  ADD COLUMN IF NOT EXISTS company text,
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS is_past_test boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS type_breakdown jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS idx_test_results_user_created
  ON public.test_results (user_id, created_at DESC);

-- 4. roadmaps: support phase-wise roadmaps (make legacy day-wise columns nullable)
ALTER TABLE public.roadmaps
  ALTER COLUMN level DROP NOT NULL,
  ALTER COLUMN background DROP NOT NULL,
  ALTER COLUMN total_days DROP NOT NULL;

ALTER TABLE public.roadmaps
  ADD COLUMN IF NOT EXISTS target_time text,
  ADD COLUMN IF NOT EXISTS current_level text,
  ADD COLUMN IF NOT EXISTS target_goal text,
  ADD COLUMN IF NOT EXISTS phases jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE UNIQUE INDEX IF NOT EXISTS idx_roadmaps_user_id
  ON public.roadmaps (user_id);

-- 5. user_xp & notifications indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_xp_user_id
  ON public.user_xp (user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_created
  ON public.notifications (user_id, created_at DESC);

