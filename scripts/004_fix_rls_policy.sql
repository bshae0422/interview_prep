-- RLS 정책 수정: 비로그인 사용자도 대학/문제 조회 가능하도록 변경

-- 기존 정책 삭제
DROP POLICY IF EXISTS "universities_select_all" ON public.universities;
DROP POLICY IF EXISTS "questions_select_all" ON public.questions;

-- 새 정책 생성: 모든 사용자(익명 포함) 조회 허용
CREATE POLICY "universities_select_public" ON public.universities
  FOR SELECT
  USING (true);

CREATE POLICY "questions_select_public" ON public.questions
  FOR SELECT
  USING (true);
