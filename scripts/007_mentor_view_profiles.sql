-- 멘토가 학생 프로필을 볼 수 있도록 정책 추가

-- 기존 정책 삭제 후 재생성
DROP POLICY IF EXISTS "profiles_select_authenticated" ON public.profiles;
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;

-- 모든 인증 사용자가 profiles 조회 가능
CREATE POLICY "profiles_select_authenticated" ON public.profiles
  FOR SELECT
  TO authenticated
  USING (true);
