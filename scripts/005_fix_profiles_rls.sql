-- profiles 테이블 RLS 정책 수정
-- 기존 정책 삭제 후 새로 생성

-- 기존 정책 삭제
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;

-- 새 정책 생성: 자신의 프로필 조회/수정 가능
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id);

-- 멘토/어드민은 모든 프로필 조회 가능 (피드백 요청 시 학생 이름 확인용)
CREATE POLICY "profiles_select_for_mentor" ON public.profiles
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() 
      AND p.role IN ('MENTOR', 'ADMIN')
    )
  );

-- sessions 테이블: 멘토가 student_id로 profiles 조회할 수 있도록
-- (이미 sessions에서 profiles를 join하기 때문에 필요)

-- scraps 테이블 정책 확인/추가
DROP POLICY IF EXISTS "scraps_select_own" ON public.scraps;
DROP POLICY IF EXISTS "scraps_insert_own" ON public.scraps;
DROP POLICY IF EXISTS "scraps_delete_own" ON public.scraps;

CREATE POLICY "scraps_select_own" ON public.scraps
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "scraps_insert_own" ON public.scraps
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "scraps_delete_own" ON public.scraps
  FOR DELETE
  USING (auth.uid() = user_id);

-- sessions 테이블 정책
DROP POLICY IF EXISTS "sessions_select_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_insert_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_update_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_delete_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_select_mentor" ON public.sessions;

CREATE POLICY "sessions_select_own" ON public.sessions
  FOR SELECT
  USING (auth.uid() = student_id);

CREATE POLICY "sessions_insert_own" ON public.sessions
  FOR INSERT
  WITH CHECK (auth.uid() = student_id);

CREATE POLICY "sessions_update_own" ON public.sessions
  FOR UPDATE
  USING (auth.uid() = student_id);

CREATE POLICY "sessions_delete_own" ON public.sessions
  FOR DELETE
  USING (auth.uid() = student_id);

-- 멘토는 피드백 요청된 세션 조회 가능
CREATE POLICY "sessions_select_mentor" ON public.sessions
  FOR SELECT
  USING (
    status = 'FEEDBACK_REQUESTED'
    AND EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() 
      AND p.role IN ('MENTOR', 'ADMIN')
    )
  );

-- feedbacks 테이블 정책
DROP POLICY IF EXISTS "feedbacks_select_student" ON public.feedbacks;
DROP POLICY IF EXISTS "feedbacks_select_mentor" ON public.feedbacks;
DROP POLICY IF EXISTS "feedbacks_insert_mentor" ON public.feedbacks;
DROP POLICY IF EXISTS "feedbacks_update_mentor" ON public.feedbacks;

-- 학생은 자신의 세션에 달린 피드백 조회 가능
CREATE POLICY "feedbacks_select_student" ON public.feedbacks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.sessions s 
      WHERE s.id = session_id 
      AND s.student_id = auth.uid()
    )
  );

-- 멘토는 모든 피드백 조회 가능
CREATE POLICY "feedbacks_select_mentor" ON public.feedbacks
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() 
      AND p.role IN ('MENTOR', 'ADMIN')
    )
  );

-- 멘토는 피드백 작성 가능
CREATE POLICY "feedbacks_insert_mentor" ON public.feedbacks
  FOR INSERT
  WITH CHECK (
    auth.uid() = mentor_id
    AND EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() 
      AND p.role IN ('MENTOR', 'ADMIN')
    )
  );

-- 멘토는 자신이 작성한 피드백 수정 가능
CREATE POLICY "feedbacks_update_mentor" ON public.feedbacks
  FOR UPDATE
  USING (auth.uid() = mentor_id);
