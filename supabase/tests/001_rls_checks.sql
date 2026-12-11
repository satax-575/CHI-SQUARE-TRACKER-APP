-- Replace placeholders before running each block in the Supabase SQL Editor:
-- <ADMIN_UUID>
-- <MEMBER1_UUID>
-- <MEMBER2_UUID>
-- <INACTIVE_MEMBER_UUID>
-- <MEMBER1_UPDATE_ID>
-- <MEMBER1_ISSUE_ID>

-- 1. Member cannot change own role
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<MEMBER1_UUID>"}', true);
-- expected: ERROR
UPDATE public.profiles SET role = 'admin' WHERE id = '<MEMBER1_UUID>';
ROLLBACK;

-- 2. Member cannot change own is_active
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<MEMBER1_UUID>"}', true);
-- expected: ERROR
UPDATE public.profiles SET is_active = false WHERE id = '<MEMBER1_UUID>';
ROLLBACK;

-- 3. Member cannot edit another member's update (0 rows updated under RLS)
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<MEMBER2_UUID>"}', true);
-- expected: 0 rows
UPDATE public.progress_updates SET working_on = 'Unauthorized edit' WHERE id = '<MEMBER1_UPDATE_ID>' RETURNING id;
ROLLBACK;

-- 4. Member cannot insert an update with another user_id
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<MEMBER2_UUID>"}', true);
-- expected: ERROR
INSERT INTO public.progress_updates (user_id, project_name, working_on, status)
VALUES ('<MEMBER1_UUID>', 'Pulse', 'Spoofed update', 'in_progress');
ROLLBACK;

-- 5. Member cannot edit another user's issue title (0 rows updated under RLS)
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<MEMBER2_UUID>"}', true);
-- expected: 0 rows
UPDATE public.issues SET title = 'Hijacked title' WHERE id = '<MEMBER1_ISSUE_ID>' RETURNING id;
ROLLBACK;

-- 6. Member CAN change another user's issue status via set_issue_status
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<MEMBER2_UUID>"}', true);
-- expected: 1 row
SELECT id, status, resolved_at FROM public.set_issue_status('<MEMBER1_ISSUE_ID>', 'in_progress');
ROLLBACK;

-- 7. Member cannot change issue reporter_id
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<MEMBER1_UUID>"}', true);
-- expected: ERROR
UPDATE public.issues SET reporter_id = '<MEMBER2_UUID>' WHERE id = '<MEMBER1_ISSUE_ID>';
ROLLBACK;

-- 8. Inactive user sees no rows in progress_updates or issues, but can read own profile
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<INACTIVE_MEMBER_UUID>"}', true);
-- expected: 0 rows
SELECT id FROM public.progress_updates;
-- expected: 0 rows
SELECT id FROM public.issues;
-- expected: 1 row
SELECT id, is_active FROM public.profiles WHERE id = '<INACTIVE_MEMBER_UUID>';
ROLLBACK;

-- 9. Anon role gets permission denied on all tables
BEGIN;
SET LOCAL ROLE anon;
-- expected: ERROR
SELECT id FROM public.profiles;
ROLLBACK;

BEGIN;
SET LOCAL ROLE anon;
-- expected: ERROR
SELECT id FROM public.progress_updates;
ROLLBACK;

BEGIN;
SET LOCAL ROLE anon;
-- expected: ERROR
SELECT id FROM public.issues;
ROLLBACK;

BEGIN;
SET LOCAL ROLE anon;
-- expected: ERROR
SELECT id FROM public.issue_comments;
ROLLBACK;

-- 10. Admin can update another member's update and issue
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<ADMIN_UUID>"}', true);
-- expected: 1 row
UPDATE public.progress_updates SET working_on = 'Admin moderated text' WHERE id = '<MEMBER1_UPDATE_ID>' RETURNING id;
-- expected: 1 row
UPDATE public.issues SET priority = 'high' WHERE id = '<MEMBER1_ISSUE_ID>' RETURNING id;
ROLLBACK;

-- 11. set_issue_status with invalid status raises
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<MEMBER1_UUID>"}', true);
-- expected: ERROR
SELECT * FROM public.set_issue_status('<MEMBER1_ISSUE_ID>', 'closed');
ROLLBACK;

-- 12. Inactive user calling set_issue_status raises
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<INACTIVE_MEMBER_UUID>"}', true);
-- expected: ERROR
SELECT * FROM public.set_issue_status('<MEMBER1_ISSUE_ID>', 'in_progress');
ROLLBACK;

-- 13. Member sets resolved_at directly on an issue; value must not change
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<MEMBER1_UUID>"}', true);
-- expected: unchanged (resolved_at remains NULL, not 2020-01-01)
UPDATE public.issues
SET resolved_at = '2020-01-01T00:00:00Z'
WHERE id = '<MEMBER1_ISSUE_ID>'
RETURNING id, status, resolved_at;
ROLLBACK;

-- 14. Member cannot change owner of a comment or insert a comment with another user_id
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<MEMBER1_UUID>"}', true);
-- expected: ERROR
UPDATE public.issue_comments SET user_id = '<MEMBER2_UUID>' WHERE issue_id = '<MEMBER1_ISSUE_ID>';
ROLLBACK;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<MEMBER1_UUID>"}', true);
-- expected: ERROR
INSERT INTO public.issue_comments (issue_id, user_id, body)
VALUES ('<MEMBER1_ISSUE_ID>', '<MEMBER2_UUID>', 'Spoofed comment');
ROLLBACK;

-- 15. Member cannot DELETE an issue or comment
BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<MEMBER1_UUID>"}', true);
-- expected: ERROR
DELETE FROM public.issues WHERE id = '<MEMBER1_ISSUE_ID>';
ROLLBACK;

BEGIN;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"<MEMBER1_UUID>"}', true);
-- expected: ERROR
DELETE FROM public.issue_comments WHERE issue_id = '<MEMBER1_ISSUE_ID>';
ROLLBACK;
