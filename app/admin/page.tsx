'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { 
  Users, 
  FileText, 
  Video, 
  MessageSquare,
  TrendingUp,
  GraduationCap,
  Loader2
} from 'lucide-react'

interface Stats {
  totalUsers: number
  students: number
  mentors: number
  admins: number
  totalQuestions: number
  totalSessions: number
  totalFeedbacks: number
  totalUniversities: number
  feedbackRequests: number
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchStats() {
      const supabase = createClient()

      // 사용자 통계
      const { data: profiles } = await supabase
        .from('profiles')
        .select('role')

      const students = profiles?.filter(p => p.role === 'STUDENT').length || 0
      const mentors = profiles?.filter(p => p.role === 'MENTOR').length || 0
      const admins = profiles?.filter(p => p.role === 'ADMIN').length || 0

      // 문제 수
      const { count: questionsCount } = await supabase
        .from('questions')
        .select('*', { count: 'exact', head: true })

      // 세션 수
      const { count: sessionsCount, error: sessionsError } = await supabase
        .from('sessions')
        .select('*', { count: 'exact', head: true })
      
      if (sessionsError) {
        console.error('Sessions count error:', JSON.stringify(sessionsError, null, 2))
      }

      // 피드백 수
      const { count: feedbacksCount, error: feedbacksError } = await supabase
        .from('feedbacks')
        .select('*', { count: 'exact', head: true })
      
      if (feedbacksError) {
        console.error('Feedbacks count error:', JSON.stringify(feedbacksError, null, 2))
      }

      // 대학 수
      const { count: universitiesCount } = await supabase
        .from('universities')
        .select('*', { count: 'exact', head: true })

      // 피드백 요청 대기 중 (피드백이 아직 없는 세션만)
      // 1. FEEDBACK_REQUESTED 상태인 세션 가져오기
      const { data: requestedSessions } = await supabase
        .from('sessions')
        .select('id')
        .eq('status', 'FEEDBACK_REQUESTED')
      
      // 2. 이미 피드백이 있는 세션 ID 가져오기
      const { data: feedbackedSessions } = await supabase
        .from('feedbacks')
        .select('session_id')
      
      const feedbackedSessionIds = new Set((feedbackedSessions || []).map(f => f.session_id))
      
      // 3. 피드백이 없는 요청만 카운트
      const feedbackRequestsCount = (requestedSessions || []).filter(
        s => !feedbackedSessionIds.has(s.id)
      ).length

      setStats({
        totalUsers: (profiles?.length || 0),
        students,
        mentors,
        admins,
        totalQuestions: questionsCount || 0,
        totalSessions: sessionsCount || 0,
        totalFeedbacks: feedbacksCount || 0,
        totalUniversities: universitiesCount || 0,
        feedbackRequests: feedbackRequestsCount || 0,
      })
      setLoading(false)
    }

    fetchStats()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">대시보드</h1>
        <p className="text-muted-foreground mt-1">
          플랫폼 전체 현황을 한눈에 확인하세요.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">전체 사용자</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalUsers}</div>
            <p className="text-xs text-muted-foreground mt-1">
              학생 {stats?.students} · 멘토 {stats?.mentors} · 관리자 {stats?.admins}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">등록된 문제</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalQuestions}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats?.totalUniversities}개 대학
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">모의면접 세션</CardTitle>
            <Video className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalSessions}</div>
            <p className="text-xs text-muted-foreground mt-1">
              총 진행된 세션
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">멘토 피드백</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.totalFeedbacks}</div>
            <p className="text-xs text-muted-foreground mt-1">
              대기 중 {stats?.feedbackRequests}건
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Info Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              피드백 요청 현황
            </CardTitle>
            <CardDescription>
              현재 대기 중인 피드백 요청
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <div className="text-4xl font-bold text-primary">
                {stats?.feedbackRequests}
              </div>
              <p className="text-muted-foreground mt-2">건의 피드백 요청 대기 중</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <GraduationCap className="h-5 w-5" />
              플랫폼 요약
            </CardTitle>
            <CardDescription>
              전체 플랫폼 통계
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">피드백 응답률</span>
                <span className="font-semibold">
                  {stats?.totalSessions ? 
                    Math.round((stats.totalFeedbacks / stats.totalSessions) * 100) : 0}%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">학생당 평균 세션</span>
                <span className="font-semibold">
                  {stats?.students ? 
                    (stats.totalSessions / stats.students).toFixed(1) : 0}회
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">대학당 평균 문제</span>
                <span className="font-semibold">
                  {stats?.totalUniversities ? 
                    (stats.totalQuestions / stats.totalUniversities).toFixed(1) : 0}개
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
