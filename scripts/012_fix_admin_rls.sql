-- Admin RLS 정책 수정 - profiles 테이블 무한 재귀 문제 해결
-- profiles 테이블을 자기 참조하지 않도록 수정

-- =====================================================
-- PROFILES 테이블 정책 정리
-- =====================================================
-- 기존 문제가 있는 정책들 모두 삭제
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;

-- 단순하게: 모든 인증 사용자가 profiles 조회 가능
CREATE POLICY "profiles_select_authenticated" ON public.profiles
  FOR SELECT
  TO authenticated
  USING (true);

-- 자신의 프로필만 INSERT 가능
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- 자신의 프로필만 UPDATE 가능 (Admin은 서버에서 처리)
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

-- =====================================================
-- SESSIONS 테이블 정책 정리
-- =====================================================
DROP POLICY IF EXISTS "sessions_select_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_select_admin" ON public.sessions;
DROP POLICY IF EXISTS "sessions_select_feedback_requested" ON public.sessions;
DROP POLICY IF EXISTS "sessions_insert_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_update_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_delete_own" ON public.sessions;

-- 학생: 자신의 세션 조회
CREATE POLICY "sessions_select_own" ON public.sessions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = student_id);

-- 멘토/관리자: 피드백 요청된 세션 조회 (모든 인증 사용자)
CREATE POLICY "sessions_select_feedback_requested" ON public.sessions
  FOR SELECT
  TO authenticated
  USING (status = 'FEEDBACK_REQUESTED');

-- 학생: 자신의 세션만 INSERT
CREATE POLICY "sessions_insert_own" ON public.sessions
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = student_id);

-- 학생: 자신의 세션만 UPDATE
CREATE POLICY "sessions_update_own" ON public.sessions
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = student_id);

-- 학생: 자신의 세션만 DELETE
CREATE POLICY "sessions_delete_own" ON public.sessions
  FOR DELETE
  TO authenticated
  USING (auth.uid() = student_id);

-- =====================================================
-- FEEDBACKS 테이블 정책 정리
-- =====================================================
DROP POLICY IF EXISTS "feedbacks_select_for_student" ON public.feedbacks;
DROP POLICY IF EXISTS "feedbacks_select_own" ON public.feedbacks;
DROP POLICY IF EXISTS "feedbacks_select_admin" ON public.feedbacks;
DROP POLICY IF EXISTS "feedbacks_insert" ON public.feedbacks;
DROP POLICY IF EXISTS "feedbacks_update_own" ON public.feedbacks;

-- 학생: 자신의 세션에 달린 피드백 조회
CREATE POLICY "feedbacks_select_for_student" ON public.feedbacks
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.sessions s 
      WHERE s.id = session_id AND s.student_id = auth.uid()
    )
  );

-- 멘토: 자신이 작성한 피드백 조회
CREATE POLICY "feedbacks_select_own" ON public.feedbacks
  FOR SELECT
  TO authenticated
  USING (mentor_id = auth.uid());

-- 멘토: 피드백 작성
CREATE POLICY "feedbacks_insert" ON public.feedbacks
  FOR INSERT
  TO authenticated
  WITH CHECK (mentor_id = auth.uid());

-- 멘토: 자신이 작성한 피드백 수정
CREATE POLICY "feedbacks_update_own" ON public.feedbacks
  FOR UPDATE
  TO authenticated
  USING (mentor_id = auth.uid());

-- =====================================================
-- SCRAPS 테이블 정책 정리
-- =====================================================
DROP POLICY IF EXISTS "scraps_select_own" ON public.scraps;
DROP POLICY IF EXISTS "scraps_select_admin" ON public.scraps;
DROP POLICY IF EXISTS "scraps_insert_own" ON public.scraps;
DROP POLICY IF EXISTS "scraps_delete_own" ON public.scraps;

-- 자신의 스크랩만 조회
CREATE POLICY "scraps_select_own" ON public.scraps
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 자신의 스크랩만 INSERT
CREATE POLICY "scraps_insert_own" ON public.scraps
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 자신의 스크랩만 DELETE
CREATE POLICY "scraps_delete_own" ON public.scraps
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- =====================================================
-- UNIVERSITIES 테이블 정책 정리
-- =====================================================
DROP POLICY IF EXISTS "universities_delete_admin" ON public.universities;

-- 대학 삭제는 service_role 키로만 가능 (Admin 페이지에서 서버 액션 사용)
-- 일반 RLS 정책 없이 service_role 사용 권장
