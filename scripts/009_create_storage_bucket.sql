-- 녹화 영상 저장을 위한 Supabase Storage 버킷 생성

-- 1. recordings 버킷 생성 (이미 있으면 무시)
INSERT INTO storage.buckets (id, name, public)
VALUES ('recordings', 'recordings', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 2. 기존 정책 삭제
DROP POLICY IF EXISTS "recordings_insert_own" ON storage.objects;
DROP POLICY IF EXISTS "recordings_select_all" ON storage.objects;
DROP POLICY IF EXISTS "recordings_delete_own" ON storage.objects;
DROP POLICY IF EXISTS "recordings_insert_authenticated" ON storage.objects;
DROP POLICY IF EXISTS "recordings_select_public" ON storage.objects;

-- 3. 인증된 사용자 업로드 허용 (간단한 정책)
CREATE POLICY "recordings_insert_authenticated" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'recordings');

-- 4. 모든 사용자 조회 허용 (public bucket)
CREATE POLICY "recordings_select_public" ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'recordings');
