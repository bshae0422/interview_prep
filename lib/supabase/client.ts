import { createClient as createSupabaseClient } from '@supabase/supabase-js'

// 브라우저 환경에서만 싱글톤 사용
let browserClient: ReturnType<typeof createSupabaseClient> | null = null

export function createClient() {
  // 서버 사이드에서는 매번 새 클라이언트 생성 (storage 없이)
  if (typeof window === 'undefined') {
    return createSupabaseClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      }
    )
  }

  // 브라우저에서는 싱글톤 + localStorage 사용
  if (browserClient) return browserClient

  browserClient = createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        storage: window.localStorage,
        storageKey: 'supabase-auth-token',
        flowType: 'pkce',
      },
    }
  )

  return browserClient
}
