-- 관리자(Admin)용 RLS 정책 추가
-- 관리자는 모든 데이터에 접근 가능

-- =====================================================
-- PROFILES 테이블 - 관리자 전체 조회/수정
-- =====================================================
DROP POLICY IF EXISTS "profiles_select_admin" ON public.profiles;
DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;

-- 관리자는 모든 프로필 조회 가능
CREATE POLICY "profiles_select_admin" ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() AND p.role = 'ADMIN'
    )
  );

-- 관리자는 모든 프로필 수정 가능 (역할 변경 등)
CREATE POLICY "profiles_update_admin" ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() AND p.role = 'ADMIN'
    )
  );

-- =====================================================
-- SESSIONS 테이블 - 관리자 전체 조회
-- =====================================================
DROP POLICY IF EXISTS "sessions_select_admin" ON public.sessions;

-- 관리자는 모든 세션 조회 가능
CREATE POLICY "sessions_select_admin" ON public.sessions
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() AND p.role = 'ADMIN'
    )
  );

-- =====================================================
-- FEEDBACKS 테이블 - 관리자 전체 조회
-- =====================================================
DROP POLICY IF EXISTS "feedbacks_select_admin" ON public.feedbacks;

-- 관리자는 모든 피드백 조회 가능
CREATE POLICY "feedbacks_select_admin" ON public.feedbacks
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() AND p.role = 'ADMIN'
    )
  );

-- =====================================================
-- UNIVERSITIES 테이블 - 관리자 삭제 권한
-- =====================================================
DROP POLICY IF EXISTS "universities_delete_admin" ON public.universities;

-- 관리자는 대학 삭제 가능
CREATE POLICY "universities_delete_admin" ON public.universities
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() AND p.role = 'ADMIN'
    )
  );

-- =====================================================
-- SCRAPS 테이블 - 관리자 전체 조회
-- =====================================================
DROP POLICY IF EXISTS "scraps_select_admin" ON public.scraps;

-- 관리자는 모든 스크랩 조회 가능
CREATE POLICY "scraps_select_admin" ON public.scraps
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p 
      WHERE p.id = auth.uid() AND p.role = 'ADMIN'
    )
  );
