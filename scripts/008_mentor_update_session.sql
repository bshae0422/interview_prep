-- MENTOR가 피드백 전송 시 세션 상태를 업데이트할 수 있도록 정책 추가

-- 모든 기존 sessions UPDATE 정책 삭제
DROP POLICY IF EXISTS "sessions_update_for_feedback" ON public.sessions;
DROP POLICY IF EXISTS "sessions_update_own" ON public.sessions;
DROP POLICY IF EXISTS "sessions_update_combined" ON public.sessions;
DROP POLICY IF EXISTS "sessions_update_mentor_feedback" ON public.sessions;
DROP POLICY IF EXISTS "sessions_update_all" ON public.sessions;

-- 하나의 통합 UPDATE 정책 (학생 본인 OR 피드백 요청 세션)
CREATE POLICY "sessions_update_all" ON public.sessions
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = student_id 
    OR status = 'FEEDBACK_REQUESTED'
  )
  WITH CHECK (true);

-- ============================================================
-- 세션당 피드백 1회만 허용하도록 UNIQUE 제약조건 추가
-- ============================================================

-- 1단계: 중복된 피드백 삭제 (가장 오래된 것만 남기고 삭제)
DELETE FROM public.feedbacks f1
WHERE EXISTS (
  SELECT 1 FROM public.feedbacks f2
  WHERE f1.session_id = f2.session_id
  AND f1.created_at > f2.created_at
);

-- 2단계: 기존 제약조건이 있으면 삭제
ALTER TABLE public.feedbacks DROP CONSTRAINT IF EXISTS feedbacks_session_id_unique;

-- 3단계: UNIQUE 제약조건 추가
ALTER TABLE public.feedbacks ADD CONSTRAINT feedbacks_session_id_unique UNIQUE (session_id);
