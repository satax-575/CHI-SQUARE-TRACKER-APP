-- Run in the Supabase SQL Editor as postgres AFTER creating these four Auth users:
-- admin@pulse.test, member1@pulse.test, member2@pulse.test, inactive@pulse.test

UPDATE public.profiles
SET role = 'admin'
WHERE email = 'admin@pulse.test';

UPDATE public.profiles
SET is_active = false
WHERE email = 'inactive@pulse.test';

WITH m1 AS (
  SELECT id FROM public.profiles WHERE email = 'member1@pulse.test'
),
inserted_updates AS (
  INSERT INTO public.progress_updates (user_id, project_name, completed_text, working_on, blocker_text, status)
  SELECT m1.id, 'Pulse Mobile', 'Set up Expo shell', 'Testing Supabase RLS policies', NULL, 'in_progress'
  FROM m1
  UNION ALL
  SELECT m1.id, 'Pulse Mobile', 'Reviewed auth flow', 'Preparing sign-in screen', 'Waiting on test accounts', 'blocked'
  FROM m1
  RETURNING id
),
inserted_issue AS (
  INSERT INTO public.issues (reporter_id, title, description, category, priority, status)
  SELECT m1.id, 'Emulator network timeout', 'Android emulator fails to reach local API intermittently.', 'technical', 'medium', 'open'
  FROM m1
  RETURNING id
)
SELECT
  (SELECT id FROM public.profiles WHERE email = 'admin@pulse.test') AS "<ADMIN_UUID>",
  (SELECT id FROM public.profiles WHERE email = 'member1@pulse.test') AS "<MEMBER1_UUID>",
  (SELECT id FROM public.profiles WHERE email = 'member2@pulse.test') AS "<MEMBER2_UUID>",
  (SELECT id FROM public.profiles WHERE email = 'inactive@pulse.test') AS "<INACTIVE_MEMBER_UUID>",
  (SELECT id FROM inserted_updates LIMIT 1) AS "<MEMBER1_UPDATE_ID>",
  (SELECT id FROM inserted_issue LIMIT 1) AS "<MEMBER1_ISSUE_ID>";
