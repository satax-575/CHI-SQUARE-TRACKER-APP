CREATE OR REPLACE FUNCTION pg_temp.run_rls_tests()
RETURNS TABLE(
  test_no int,
  test_name text,
  expected text,
  actual text,
  result text
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_admin_id uuid;
  v_member1_id uuid;
  v_member2_id uuid;
  v_inactive_id uuid;
  v_update_id uuid;
  v_issue_id uuid;
  v_comment_id uuid;
  v_results jsonb := '[]'::jsonb;
  v_case jsonb;
  v_cases jsonb;
  v_no int;
  v_name text;
  v_role text;
  v_sub uuid;
  v_mode text;
  v_expected text;
  v_expected_cnt int;
  v_sql text;
  v_actual text;
  v_passed boolean;
  v_cnt int;
  v_status text;
  v_ts1 timestamptz;
  v_ts2 timestamptz;
BEGIN
  SELECT id INTO v_admin_id FROM auth.users WHERE email = 'admin@pulse.test';
  IF v_admin_id IS NULL THEN
    RAISE EXCEPTION 'Missing user in auth.users: admin@pulse.test';
  END IF;

  SELECT id INTO v_member1_id FROM auth.users WHERE email = 'member1@pulse.test';
  IF v_member1_id IS NULL THEN
    RAISE EXCEPTION 'Missing user in auth.users: member1@pulse.test';
  END IF;

  SELECT id INTO v_member2_id FROM auth.users WHERE email = 'member2@pulse.test';
  IF v_member2_id IS NULL THEN
    RAISE EXCEPTION 'Missing user in auth.users: member2@pulse.test';
  END IF;

  SELECT id INTO v_inactive_id FROM auth.users WHERE email = 'inactive@pulse.test';
  IF v_inactive_id IS NULL THEN
    RAISE EXCEPTION 'Missing user in auth.users: inactive@pulse.test';
  END IF;

  BEGIN
    INSERT INTO public.profiles (id, email, full_name, role, is_active)
    VALUES
      (v_admin_id, 'admin@pulse.test', 'Admin', 'admin', true),
      (v_member1_id, 'member1@pulse.test', 'Member One', 'member', true),
      (v_member2_id, 'member2@pulse.test', 'Member Two', 'member', true),
      (v_inactive_id, 'inactive@pulse.test', 'Inactive User', 'member', false)
    ON CONFLICT (id) DO NOTHING;

    UPDATE public.profiles SET role = 'admin', is_active = true WHERE id = v_admin_id;
    UPDATE public.profiles SET role = 'member', is_active = true WHERE id = v_member1_id;
    UPDATE public.profiles SET role = 'member', is_active = true WHERE id = v_member2_id;
    UPDATE public.profiles SET role = 'member', is_active = false WHERE id = v_inactive_id;

    INSERT INTO public.progress_updates (user_id, project_name, completed_text, working_on, blocker_text, status)
    VALUES (v_member1_id, 'Pulse Mobile', 'Setup', 'RLS test update', NULL, 'in_progress')
    RETURNING id INTO v_update_id;

    INSERT INTO public.issues (reporter_id, title, description, category, priority, status)
    VALUES (v_member1_id, 'RLS test issue', 'Issue created for RLS checks.', 'technical', 'medium', 'open')
    RETURNING id INTO v_issue_id;

    INSERT INTO public.issue_comments (issue_id, user_id, body)
    VALUES (v_issue_id, v_member1_id, 'Initial test comment')
    RETURNING id INTO v_comment_id;

    v_cases := jsonb_build_array(
      jsonb_build_object(
        'no', 1, 'name', 'Member cannot change own role',
        'role', 'authenticated', 'sub', v_member1_id, 'mode', 'error', 'expected', 'ERROR',
        'sql', format('UPDATE public.profiles SET role = %L WHERE id = %L', 'admin', v_member1_id)
      ),
      jsonb_build_object(
        'no', 2, 'name', 'Member cannot change own is_active',
        'role', 'authenticated', 'sub', v_member1_id, 'mode', 'error', 'expected', 'ERROR',
        'sql', format('UPDATE public.profiles SET is_active = false WHERE id = %L', v_member1_id)
      ),
      jsonb_build_object(
        'no', 3, 'name', 'Member cannot edit another member''s update',
        'role', 'authenticated', 'sub', v_member2_id, 'mode', 'row_count', 'expected', '0 rows', 'cnt', 0,
        'sql', format('UPDATE public.progress_updates SET working_on = %L WHERE id = %L', 'Unauthorized edit', v_update_id)
      ),
      jsonb_build_object(
        'no', 4, 'name', 'Member cannot insert update with another user_id',
        'role', 'authenticated', 'sub', v_member2_id, 'mode', 'error', 'expected', 'ERROR',
        'sql', format('INSERT INTO public.progress_updates (user_id, project_name, working_on, status) VALUES (%L, %L, %L, %L)', v_member1_id, 'Pulse', 'Spoofed update', 'in_progress')
      ),
      jsonb_build_object(
        'no', 5, 'name', 'Member cannot edit another user''s issue title',
        'role', 'authenticated', 'sub', v_member2_id, 'mode', 'row_count', 'expected', '0 rows', 'cnt', 0,
        'sql', format('UPDATE public.issues SET title = %L WHERE id = %L', 'Hijacked title', v_issue_id)
      ),
      jsonb_build_object(
        'no', 6, 'name', 'Member can change another user''s issue status via set_issue_status',
        'role', 'authenticated', 'sub', v_member2_id, 'mode', 'status_in_progress', 'expected', 'status = in_progress',
        'sql', format('SELECT status FROM public.set_issue_status(%L, %L)', v_issue_id, 'in_progress')
      ),
      jsonb_build_object(
        'no', 7, 'name', 'Member cannot change issue reporter_id',
        'role', 'authenticated', 'sub', v_member1_id, 'mode', 'error', 'expected', 'ERROR',
        'sql', format('UPDATE public.issues SET reporter_id = %L WHERE id = %L', v_member2_id, v_issue_id)
      ),
      jsonb_build_object(
        'no', 8, 'name', 'Inactive user sees 0 progress_updates',
        'role', 'authenticated', 'sub', v_inactive_id, 'mode', 'select_count', 'expected', '0 rows', 'cnt', 0,
        'sql', 'SELECT id FROM public.progress_updates'
      ),
      jsonb_build_object(
        'no', 9, 'name', 'Inactive user sees 0 issues',
        'role', 'authenticated', 'sub', v_inactive_id, 'mode', 'select_count', 'expected', '0 rows', 'cnt', 0,
        'sql', 'SELECT id FROM public.issues'
      ),
      jsonb_build_object(
        'no', 10, 'name', 'Inactive user can read own profile',
        'role', 'authenticated', 'sub', v_inactive_id, 'mode', 'select_count', 'expected', '1 row', 'cnt', 1,
        'sql', format('SELECT id FROM public.profiles WHERE id = %L', v_inactive_id)
      ),
      jsonb_build_object(
        'no', 11, 'name', 'Anon gets permission denied on profiles',
        'role', 'anon', 'sub', NULL, 'mode', 'error', 'expected', 'ERROR',
        'sql', 'SELECT id FROM public.profiles'
      ),
      jsonb_build_object(
        'no', 12, 'name', 'Anon gets permission denied on progress_updates',
        'role', 'anon', 'sub', NULL, 'mode', 'error', 'expected', 'ERROR',
        'sql', 'SELECT id FROM public.progress_updates'
      ),
      jsonb_build_object(
        'no', 13, 'name', 'Anon gets permission denied on issues',
        'role', 'anon', 'sub', NULL, 'mode', 'error', 'expected', 'ERROR',
        'sql', 'SELECT id FROM public.issues'
      ),
      jsonb_build_object(
        'no', 14, 'name', 'Anon gets permission denied on issue_comments',
        'role', 'anon', 'sub', NULL, 'mode', 'error', 'expected', 'ERROR',
        'sql', 'SELECT id FROM public.issue_comments'
      ),
      jsonb_build_object(
        'no', 15, 'name', 'Admin can update another member''s progress update',
        'role', 'authenticated', 'sub', v_admin_id, 'mode', 'row_count', 'expected', '1 row', 'cnt', 1,
        'sql', format('UPDATE public.progress_updates SET working_on = %L WHERE id = %L', 'Admin moderated text', v_update_id)
      ),
      jsonb_build_object(
        'no', 16, 'name', 'Admin can update another member''s issue',
        'role', 'authenticated', 'sub', v_admin_id, 'mode', 'row_count', 'expected', '1 row', 'cnt', 1,
        'sql', format('UPDATE public.issues SET priority = %L WHERE id = %L', 'high', v_issue_id)
      ),
      jsonb_build_object(
        'no', 17, 'name', 'set_issue_status with invalid status raises',
        'role', 'authenticated', 'sub', v_member1_id, 'mode', 'error', 'expected', 'ERROR',
        'sql', format('SELECT * FROM public.set_issue_status(%L, %L)', v_issue_id, 'closed')
      ),
      jsonb_build_object(
        'no', 18, 'name', 'Inactive user calling set_issue_status raises',
        'role', 'authenticated', 'sub', v_inactive_id, 'mode', 'error', 'expected', 'ERROR',
        'sql', format('SELECT * FROM public.set_issue_status(%L, %L)', v_issue_id, 'in_progress')
      ),
      jsonb_build_object(
        'no', 19, 'name', 'Member setting resolved_at directly leaves resolved_at unchanged',
        'role', 'authenticated', 'sub', v_member1_id, 'mode', 'resolved_at_unchanged', 'expected', 'NULL (unchanged)',
        'sql', format('UPDATE public.issues SET resolved_at = %L WHERE id = %L RETURNING resolved_at', '2020-01-01T00:00:00Z', v_issue_id)
      ),
      jsonb_build_object(
        'no', 20, 'name', 'Member cannot change comment owner',
        'role', 'authenticated', 'sub', v_member1_id, 'mode', 'error', 'expected', 'ERROR',
        'sql', format('UPDATE public.issue_comments SET user_id = %L WHERE id = %L', v_member2_id, v_comment_id)
      ),
      jsonb_build_object(
        'no', 21, 'name', 'Member cannot insert comment with another user_id',
        'role', 'authenticated', 'sub', v_member1_id, 'mode', 'error', 'expected', 'ERROR',
        'sql', format('INSERT INTO public.issue_comments (issue_id, user_id, body) VALUES (%L, %L, %L)', v_issue_id, v_member2_id, 'Spoofed comment')
      ),
      jsonb_build_object(
        'no', 22, 'name', 'Member cannot delete an issue',
        'role', 'authenticated', 'sub', v_member1_id, 'mode', 'error', 'expected', 'ERROR',
        'sql', format('DELETE FROM public.issues WHERE id = %L', v_issue_id)
      ),
      jsonb_build_object(
        'no', 23, 'name', 'Member cannot delete a comment',
        'role', 'authenticated', 'sub', v_member1_id, 'mode', 'error', 'expected', 'ERROR',
        'sql', format('DELETE FROM public.issue_comments WHERE id = %L', v_comment_id)
      ),
      jsonb_build_object(
        'no', 24, 'name', 'Admin can read all active profiles',
        'role', 'authenticated', 'sub', v_admin_id, 'mode', 'select_count', 'expected', '3 rows', 'cnt', 3,
        'sql', format('SELECT id FROM public.profiles WHERE id IN (%L, %L, %L, %L)', v_admin_id, v_member1_id, v_member2_id, v_inactive_id)
      ),
      jsonb_build_object(
        'no', 25, 'name', 'Member cannot see inactive member''s profile',
        'role', 'authenticated', 'sub', v_member1_id, 'mode', 'select_count', 'expected', '0 rows', 'cnt', 0,
        'sql', format('SELECT id FROM public.profiles WHERE id = %L', v_inactive_id)
      ),
      jsonb_build_object(
        'no', 26, 'name', 'Member can insert an issue as themselves',
        'role', 'authenticated', 'sub', v_member1_id, 'mode', 'row_count', 'expected', '1 row', 'cnt', 1,
        'sql', format('INSERT INTO public.issues (reporter_id, title, description, category, priority) VALUES (%L, %L, %L, %L, %L)', v_member1_id, 'Member issue', 'Created by reporter', 'technical', 'low')
      ),
      jsonb_build_object(
        'no', 27, 'name', 'Member can insert a comment as themselves',
        'role', 'authenticated', 'sub', v_member2_id, 'mode', 'row_count', 'expected', '1 row', 'cnt', 1,
        'sql', format('INSERT INTO public.issue_comments (issue_id, user_id, body) VALUES (%L, %L, %L)', v_issue_id, v_member2_id, 'Own comment')
      ),
      jsonb_build_object(
        'no', 28, 'name', 'set_issue_status to resolved sets resolved_at, and back to open clears it',
        'role', 'authenticated', 'sub', v_member2_id, 'mode', 'resolve_reopen', 'expected', 'set then cleared',
        'sql', ''
      ),
      jsonb_build_object(
        'no', 29, 'name', 'Member can edit their own progress update',
        'role', 'authenticated', 'sub', v_member1_id, 'mode', 'row_count', 'expected', '1 row', 'cnt', 1,
        'sql', format('UPDATE public.progress_updates SET working_on = %L WHERE id = %L', 'Edited by owner', v_update_id)
      ),
      jsonb_build_object(
        'no', 30, 'name', 'Admin cannot see inactive member profile',
        'role', 'authenticated', 'sub', v_admin_id, 'mode', 'select_count', 'expected', '0 rows', 'cnt', 0,
        'sql', format('SELECT id FROM public.profiles WHERE id = %L', v_inactive_id)
      ),
      jsonb_build_object(
        'no', 31, 'name', 'Anon cannot select from team_overview',
        'role', 'anon', 'sub', NULL, 'mode', 'error', 'expected', 'ERROR',
        'sql', 'SELECT id FROM public.team_overview'
      ),
      jsonb_build_object(
        'no', 32, 'name', 'Active member sees only active members in team_overview',
        'role', 'authenticated', 'sub', v_member1_id, 'mode', 'select_count', 'expected', '3 rows', 'cnt', 3,
        'sql', format('SELECT id FROM public.team_overview WHERE id IN (%L, %L, %L, %L)', v_admin_id, v_member1_id, v_member2_id, v_inactive_id)
      ),
      jsonb_build_object(
        'no', 33, 'name', 'Inactive user sees 0 rows in team_overview',
        'role', 'authenticated', 'sub', v_inactive_id, 'mode', 'select_count', 'expected', '0 rows', 'cnt', 0,
        'sql', 'SELECT id FROM public.team_overview'
      ),
      jsonb_build_object(
        'no', 34, 'name', 'Inactive profile does not appear in team_overview for admin',
        'role', 'authenticated', 'sub', v_admin_id, 'mode', 'select_count', 'expected', '0 rows', 'cnt', 0,
        'sql', format('SELECT id FROM public.team_overview WHERE id = %L', v_inactive_id)
      )
    );

    FOR v_case IN SELECT * FROM jsonb_array_elements(v_cases) LOOP
      v_no := (v_case ->> 'no')::int;
      v_name := v_case ->> 'name';
      v_role := v_case ->> 'role';
      v_sub := NULLIF(v_case ->> 'sub', '')::uuid;
      v_mode := v_case ->> 'mode';
      v_expected := v_case ->> 'expected';
      v_expected_cnt := (v_case ->> 'cnt')::int;
      v_sql := v_case ->> 'sql';
      v_actual := NULL;
      v_passed := false;

      BEGIN
        IF v_role = 'authenticated' THEN
          SET LOCAL ROLE authenticated;
          PERFORM set_config(
            'request.jwt.claims',
            json_build_object('sub', v_sub::text, 'role', 'authenticated')::text,
            true
          );
        ELSE
          SET LOCAL ROLE anon;
          PERFORM set_config('request.jwt.claims', '{"role":"anon"}', true);
        END IF;

        IF v_mode = 'error' THEN
          EXECUTE v_sql;
          v_actual := 'NO ERROR';
          v_passed := false;
        ELSIF v_mode = 'row_count' THEN
          EXECUTE v_sql;
          GET DIAGNOSTICS v_cnt = ROW_COUNT;
          v_actual := v_cnt || CASE WHEN v_cnt = 1 THEN ' row' ELSE ' rows' END;
          v_passed := (v_cnt = v_expected_cnt);
        ELSIF v_mode = 'select_count' THEN
          EXECUTE format('SELECT count(*)::int FROM (%s) _sub', v_sql) INTO v_cnt;
          v_actual := v_cnt || CASE WHEN v_cnt = 1 THEN ' row' ELSE ' rows' END;
          v_passed := (v_cnt = v_expected_cnt);
        ELSIF v_mode = 'status_in_progress' THEN
          EXECUTE v_sql INTO v_status;
          v_actual := 'status = ' || COALESCE(v_status, 'NULL');
          v_passed := (v_status = 'in_progress');
        ELSIF v_mode = 'resolved_at_unchanged' THEN
          EXECUTE v_sql INTO v_ts1;
          v_actual := COALESCE(v_ts1::text, 'NULL (unchanged)');
          v_passed := (v_ts1 IS NULL);
        ELSIF v_mode = 'resolve_reopen' THEN
          SELECT resolved_at INTO v_ts1 FROM public.set_issue_status(v_issue_id, 'resolved');
          SELECT resolved_at INTO v_ts2 FROM public.set_issue_status(v_issue_id, 'open');
          IF v_ts1 IS NOT NULL AND v_ts2 IS NULL THEN
            v_actual := 'set then cleared';
            v_passed := true;
          ELSE
            v_actual := format(
              'resolved=%s, open=%s',
              COALESCE(v_ts1::text, 'NULL'),
              COALESCE(v_ts2::text, 'NULL')
            );
            v_passed := false;
          END IF;
        END IF;

        RAISE EXCEPTION USING ERRCODE = 'P0002';
      EXCEPTION
        WHEN SQLSTATE 'P0002' THEN
          NULL;
        WHEN OTHERS THEN
          IF v_mode = 'error' THEN
            v_actual := 'ERROR: ' || SQLERRM;
            v_passed := true;
          ELSE
            v_actual := 'ERROR: ' || SQLERRM;
            v_passed := false;
          END IF;
      END;

      RESET ROLE;
      PERFORM set_config('request.jwt.claims', '', true);

      v_results := v_results || jsonb_build_array(
        jsonb_build_object(
          'test_no', v_no,
          'test_name', v_name,
          'expected', v_expected,
          'actual', v_actual,
          'result', CASE WHEN v_passed THEN 'PASS' ELSE 'FAIL' END
        )
      );
    END LOOP;

    RAISE EXCEPTION USING ERRCODE = 'P0003';
  EXCEPTION
    WHEN SQLSTATE 'P0003' THEN
      NULL;
  END;

  RETURN QUERY
  SELECT
    (item ->> 'test_no')::int,
    item ->> 'test_name',
    item ->> 'expected',
    item ->> 'actual',
    item ->> 'result'
  FROM jsonb_array_elements(v_results) AS item;
END;
$$;

SELECT * FROM pg_temp.run_rls_tests() ORDER BY test_no;
