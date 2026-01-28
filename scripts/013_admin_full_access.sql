-- Admin이 모든 데이터를 볼 수 있도록 정책 추가
-- profiles 테이블을 참조하지 않고, 모든 인증 사용자에게 SELECT 허용
-- (Admin 권한 체크는 프론트엔드/백엔드에서 수행)

-- =====================================================
-- SESSIONS 테이블 - 모든 인증 사용자 조회 가능
-- =====================================================
DROP POLICY IF EXISTS "sessions_select_all_authenticated" ON public.sessions;

-- 모든 인증 사용자가 세션 조회 가능 (Admin 대시보드용)
CREATE POLICY "sessions_select_all_authenticated" ON public.sessions
  FOR SELECT
  TO authenticated
  USING (true);

-- 기존 정책들 제거 (위 정책이 모든 SELECT를 커버)
DROP POLICY IF EXISTS "sessions_select_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_select_feedback_requested" ON public.sessions;

-- =====================================================
-- FEEDBACKS 테이블 - 모든 인증 사용자 조회 가능
-- =====================================================
DROP POLICY IF EXISTS "feedbacks_select_all_authenticated" ON public.feedbacks;

-- 모든 인증 사용자가 피드백 조회 가능 (Admin 대시보드용)
CREATE POLICY "feedbacks_select_all_authenticated" ON public.feedbacks
  FOR SELECT
  TO authenticated
  USING (true);

-- 기존 정책들 제거 (위 정책이 모든 SELECT를 커버)
DROP POLICY IF EXISTS "feedbacks_select_for_student" ON public.feedbacks;
DROP POLICY IF EXISTS "feedbacks_select_own" ON public.feedbacks;

-- =====================================================
-- SCRAPS 테이블 - 모든 인증 사용자 조회 가능
-- =====================================================
DROP POLICY IF EXISTS "scraps_select_all_authenticated" ON public.scraps;

-- 모든 인증 사용자가 스크랩 조회 가능 (Admin 대시보드용)
CREATE POLICY "scraps_select_all_authenticated" ON public.scraps
  FOR SELECT
  TO authenticated
  USING (true);

-- 기존 정책 제거
DROP POLICY IF EXISTS "scraps_select_own" ON public.scraps;
