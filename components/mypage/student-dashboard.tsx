'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { 
  Bookmark, 
  Video, 
  Play, 
  Clock, 
  MessageSquare,
  CheckCircle,
  AlertCircle,
  Loader2,
  BookOpen
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { ko } from 'date-fns/locale'

interface ScrapItem {
  id: string
  created_at: string
  questions: {
    id: string
    title: string
    year: number
    stream: string
    admission_type: string
    universities: {
      name: string
    } | null
  }
}

interface SessionItem {
  id: string
  created_at: string
  status: string
  memo: string | null
  analysis_time: number
  answer_time: number
  questions: {
    id: string
    title: string
    year: number
    stream: string
    universities: {
      name: string
    } | null
  }
  feedbacks: {
    id: string
    comment: string
    created_at: string
  }[]
}

const streamLabels: Record<string, string> = {
  HUMANITIES: '인문계열',
  SOCIAL: '사회계열',
  NATURAL: '자연계열',
}

const statusLabels: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  DRAFT: { label: '임시저장', variant: 'outline' },
  COMPLETED: { label: '완료', variant: 'secondary' },
  FEEDBACK_REQUESTED: { label: '피드백 요청됨', variant: 'default' },
}

export function StudentDashboard() {
  const [scraps, setScraps] = useState<ScrapItem[]>([])
  const [sessions, setSessions] = useState<SessionItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) return

      console.log('Fetching data for user:', user.id)
      
      // ===== Fetch scraps =====
      const { data: scrapsRaw, error: scrapsError } = await supabase
        .from('scraps')
        .select('id, created_at, question_id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })

      if (scrapsError) {
        console.error('Scraps fetch error:', JSON.stringify(scrapsError, null, 2))
      }
      console.log('Scraps fetched:', scrapsRaw?.length || 0)

      const processedScraps: ScrapItem[] = await Promise.all(
        (scrapsRaw || []).map(async (scrap) => {
          let questionData = null
          if (scrap.question_id) {
            const { data: qData } = await supabase
              .from('questions')
              .select('id, title, year, stream, admission_type, university_id')
              .eq('id', scrap.question_id)
              .single()
            
            if (qData) {
              let universityData = null
              if (qData.university_id) {
                const { data: uData } = await supabase
                  .from('universities')
                  .select('name')
                  .eq('id', qData.university_id)
                  .single()
                universityData = uData
              }
              questionData = { ...qData, universities: universityData }
            }
          }
          return {
            id: scrap.id,
            created_at: scrap.created_at,
            questions: questionData
          } as ScrapItem
        })
      )

      // ===== Fetch sessions =====
      const { data: sessionsRaw, error: sessionsError } = await supabase
        .from('sessions')
        .select('id, created_at, status, memo, analysis_time, answer_time, question_id')
        .eq('student_id', user.id)
        .order('created_at', { ascending: false })

      if (sessionsError) {
        console.error('Sessions fetch error:', JSON.stringify(sessionsError, null, 2))
        console.error('Sessions error code:', sessionsError.code)
        console.error('Sessions error message:', sessionsError.message)
        console.error('Sessions error details:', sessionsError.details)
      }
      console.log('Sessions fetched:', sessionsRaw?.length || 0)

      const processedSessions: SessionItem[] = await Promise.all(
        (sessionsRaw || []).map(async (session) => {
          // 질문 정보
          let questionData = null
          if (session.question_id) {
            const { data: qData } = await supabase
              .from('questions')
              .select('id, title, year, stream, university_id')
              .eq('id', session.question_id)
              .single()
            
            if (qData) {
              let universityData = null
              if (qData.university_id) {
                const { data: uData } = await supabase
                  .from('universities')
                  .select('name')
                  .eq('id', qData.university_id)
                  .single()
                universityData = uData
              }
              questionData = { ...qData, universities: universityData }
            }
          }

          // 피드백 정보
          const { data: feedbacksData } = await supabase
            .from('feedbacks')
            .select('id, comment, created_at')
            .eq('session_id', session.id)
            .order('created_at', { ascending: false })

          return {
            id: session.id,
            created_at: session.created_at,
            status: session.status,
            memo: session.memo,
            analysis_time: session.analysis_time,
            answer_time: session.answer_time,
            questions: questionData,
            feedbacks: feedbacksData || []
          } as SessionItem
        })
      )

      setScraps(processedScraps)
      setSessions(processedSessions)
      setLoading(false)
    }

    fetchData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <Tabs defaultValue="sessions" className="space-y-6">
      <TabsList className="grid w-full grid-cols-2 max-w-md">
        <TabsTrigger value="sessions" className="gap-2">
          <Video className="h-4 w-4" />
          모의면접 기록
        </TabsTrigger>
        <TabsTrigger value="scraps" className="gap-2">
          <Bookmark className="h-4 w-4" />
          스크랩
        </TabsTrigger>
      </TabsList>

      {/* Sessions Tab */}
      <TabsContent value="sessions" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Video className="h-5 w-5" />
              모의면접 기록
            </CardTitle>
            <CardDescription>
              지금까지 진행한 모의면접 세션을 확인하세요.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sessions.length === 0 ? (
              <div className="text-center py-8">
                <Video className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">아직 모의면접 기록이 없습니다.</p>
                <Link href="/simulation">
                  <Button>
                    <Play className="h-4 w-4 mr-2" />
                    모의면접 시작하기
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {sessions.map((session) => (
                  <Card key={session.id} className="bg-muted/30">
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant={statusLabels[session.status]?.variant || 'outline'}>
                              {statusLabels[session.status]?.label || session.status}
                            </Badge>
                            {session.feedbacks && session.feedbacks.length > 0 && (
                              <Badge variant="default" className="bg-green-600">
                                <MessageSquare className="h-3 w-3 mr-1" />
                                피드백 도착
                              </Badge>
                            )}
                          </div>
                          <h4 className="font-medium text-foreground truncate">
                            {session.questions?.title}
                          </h4>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {session.questions?.universities && (
                              <Badge variant="outline" className="text-xs">
                                {session.questions.universities.name}
                              </Badge>
                            )}
                            <Badge variant="secondary" className="text-xs">
                              {session.questions?.year}학년도
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              {streamLabels[session.questions?.stream] || session.questions?.stream}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDistanceToNow(new Date(session.created_at), { 
                              addSuffix: true, 
                              locale: ko 
                            })}
                          </p>
                        </div>
                        <Link href={`/mypage/session/${session.id}`}>
                          <Button variant="outline" size="sm">
                            상세보기
                          </Button>
                        </Link>
                      </div>

                      {/* Feedback Preview */}
                      {session.feedbacks && session.feedbacks.length > 0 && (
                        <div className="mt-4 pt-4 border-t">
                          <p className="text-sm font-medium flex items-center gap-2 mb-2">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            멘토 피드백
                          </p>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {session.feedbacks[0].comment}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      {/* Scraps Tab */}
      <TabsContent value="scraps" className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bookmark className="h-5 w-5" />
              스크랩한 문제
            </CardTitle>
            <CardDescription>
              나중에 풀어보기 위해 저장한 문제들입니다.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {scraps.length === 0 ? (
              <div className="text-center py-8">
                <Bookmark className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">스크랩한 문제가 없습니다.</p>
                <Link href="/questions">
                  <Button>
                    <BookOpen className="h-4 w-4 mr-2" />
                    문제 은행 둘러보기
                  </Button>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {scraps.map((scrap) => (
                  <Card key={scrap.id} className="bg-muted/30">
                    <CardContent className="pt-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <h4 className="font-medium text-foreground truncate">
                            {scrap.questions?.title}
                          </h4>
                          <div className="flex flex-wrap gap-2 mt-2">
                            {scrap.questions?.universities && (
                              <Badge variant="outline" className="text-xs">
                                {scrap.questions.universities.name}
                              </Badge>
                            )}
                            <Badge variant="secondary" className="text-xs">
                              {scrap.questions?.year}학년도
                            </Badge>
                            <Badge variant="secondary" className="text-xs">
                              {streamLabels[scrap.questions?.stream] || scrap.questions?.stream}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {scrap.questions?.admission_type}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">
                            스크랩: {formatDistanceToNow(new Date(scrap.created_at), { 
                              addSuffix: true, 
                              locale: ko 
                            })}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Link href={`/simulation/${scrap.questions?.id}`}>
                            <Button size="sm">
                              <Play className="h-4 w-4 mr-1" />
                              연습
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  )
}
