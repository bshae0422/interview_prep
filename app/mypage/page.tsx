'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Navigation } from '@/components/navigation'
import { StudentDashboard } from '@/components/mypage/student-dashboard'
import { MentorDashboard } from '@/components/mypage/mentor-dashboard'
import { Card, CardContent } from '@/components/ui/card'
import { Loader2 } from 'lucide-react'

interface Profile {
  name: string | null
  role: string | null
}

export default function MyPage() {
  const router = useRouter()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchProfile = async () => {
      const supabase = createClient()
      const { data: { user }, error: authError } = await supabase.auth.getUser()

      if (authError || !user) {
        console.log('Auth error or no user:', authError)
        router.push('/login')
        return
      }

      // Try to get profile
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('name, role')
        .eq('id', user.id)
        .single()

      if (profileError) {
        console.log('Profile error:', profileError)
        
        // Profile doesn't exist, try to create it
        if (profileError.code === 'PGRST116') {
          const { data: newProfile, error: insertError } = await supabase
            .from('profiles')
            .insert({
              id: user.id,
              email: user.email,
              name: user.user_metadata?.name || user.email?.split('@')[0] || 'User',
              role: user.user_metadata?.role || 'STUDENT'
            })
            .select('name, role')
            .single()

          if (!insertError && newProfile) {
            setProfile(newProfile)
            setLoading(false)
            return
          }
        }
        
        // If still failing, use default values from user metadata
        setProfile({
          name: user.user_metadata?.name || user.email?.split('@')[0] || 'User',
          role: user.user_metadata?.role || 'STUDENT'
        })
        setLoading(false)
        return
      }

      setProfile(profileData)
      setLoading(false)
    }

    fetchProfile()
  }, [router])

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="flex items-center justify-center h-[calc(100vh-64px)]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="flex items-center justify-center py-12">
              <p className="text-muted-foreground">프로필 정보를 불러올 수 없습니다.</p>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">마이페이지</h1>
          <p className="text-muted-foreground">
            안녕하세요, {profile.name || '사용자'}님!
          </p>
        </div>

        {profile.role === 'MENTOR' || profile.role === 'ADMIN' ? (
          <MentorDashboard />
        ) : (
          <StudentDashboard />
        )}
      </main>
    </div>
  )
}
