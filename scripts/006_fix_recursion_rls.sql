-- RLS 정책 무한 재귀 문제 해결
-- profiles 테이블에서 자기 자신을 참조하지 않도록 수정

-- 기존 문제가 있는 정책들 삭제
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_for_mentor" ON public.profiles;

DROP POLICY IF EXISTS "sessions_select_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_insert_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_update_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_delete_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_select_mentor" ON public.sessions;

DROP POLICY IF EXISTS "feedbacks_select_student" ON public.feedbacks;
DROP POLICY IF EXISTS "feedbacks_select_mentor" ON public.feedbacks;
DROP POLICY IF EXISTS "feedbacks_insert_mentor" ON public.feedbacks;
DROP POLICY IF EXISTS "feedbacks_update_mentor" ON public.feedbacks;

-- =====================================================
-- PROFILES 테이블 정책 (단순하게)
-- =====================================================
-- 자신의 프로필만 조회/수정 가능
CREATE POLICY "profiles_select_own" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- =====================================================
-- SESSIONS 테이블 정책
-- =====================================================
-- 학생: 자신의 세션만 조회/수정 가능
CREATE POLICY "sessions_select_own" ON public.sessions
  FOR SELECT USING (auth.uid() = student_id);

CREATE POLICY "sessions_insert_own" ON public.sessions
  FOR INSERT WITH CHECK (auth.uid() = student_id);

CREATE POLICY "sessions_update_own" ON public.sessions
  FOR UPDATE USING (auth.uid() = student_id);

CREATE POLICY "sessions_delete_own" ON public.sessions
  FOR DELETE USING (auth.uid() = student_id);

-- 멘토: 피드백 요청된 세션 조회 가능 (role 체크를 JWT에서 직접)
-- auth.jwt()에서 role을 확인하거나, 단순히 status만 체크
CREATE POLICY "sessions_select_feedback_requested" ON public.sessions
  FOR SELECT USING (status = 'FEEDBACK_REQUESTED');

-- =====================================================
-- FEEDBACKS 테이블 정책
-- =====================================================
-- 학생: 자신의 세션에 달린 피드백 조회
CREATE POLICY "feedbacks_select_for_student" ON public.feedbacks
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.sessions s 
      WHERE s.id = session_id AND s.student_id = auth.uid()
    )
  );

-- 멘토: 자신이 작성한 피드백 조회
CREATE POLICY "feedbacks_select_own" ON public.feedbacks
  FOR SELECT USING (mentor_id = auth.uid());

-- 멘토: 피드백 작성 (자신의 ID로만)
CREATE POLICY "feedbacks_insert" ON public.feedbacks
  FOR INSERT WITH CHECK (mentor_id = auth.uid());

-- 멘토: 자신이 작성한 피드백 수정
CREATE POLICY "feedbacks_update_own" ON public.feedbacks
  FOR UPDATE USING (mentor_id = auth.uid());

-- =====================================================
-- SCRAPS 테이블 정책 (이미 있을 수 있지만 확인)
-- =====================================================
DROP POLICY IF EXISTS "scraps_select_own" ON public.scraps;
DROP POLICY IF EXISTS "scraps_insert_own" ON public.scraps;
DROP POLICY IF EXISTS "scraps_delete_own" ON public.scraps;

CREATE POLICY "scraps_select_own" ON public.scraps
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "scraps_insert_own" ON public.scraps
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "scraps_delete_own" ON public.scraps
  FOR DELETE USING (auth.uid() = user_id);
