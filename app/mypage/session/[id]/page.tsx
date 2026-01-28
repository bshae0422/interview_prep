'use client'

import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Navigation } from '@/components/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  ArrowLeft, 
  Clock, 
  BookOpen, 
  MessageSquare,
  CheckCircle,
  AlertCircle,
  Loader2,
  Play,
  Calendar,
  Video
} from 'lucide-react'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'

interface SessionDetail {
  id: string
  created_at: string
  status: string
  memo: string | null
  media_url: string | null
  analysis_time: number
  answer_time: number
  questions: {
    id: string
    title: string
    year: number
    stream: string
    content: string
    admission_type: string
    universities: {
      name: string
    } | null
  }
  feedbacks: {
    id: string
    comment: string
    created_at: string
    profiles: {
      name: string | null
    } | null
  }[]
}

const streamLabels: Record<string, string> = {
  HUMANITIES: '인문계열',
  SOCIAL: '사회계열',
  NATURAL: '자연계열',
}

const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline'; icon: typeof CheckCircle }> = {
  DRAFT: { label: '임시저장', variant: 'outline', icon: AlertCircle },
  COMPLETED: { label: '완료', variant: 'secondary', icon: CheckCircle },
  FEEDBACK_REQUESTED: { label: '피드백 요청됨', variant: 'default', icon: MessageSquare },
}

export default function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [session, setSession] = useState<SessionDetail | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchSession() {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()

      if (!user) {
        router.push('/login')
        return
      }

      // 1. 세션 기본 정보 가져오기
      const { data: sessionData, error: sessionError } = await supabase
        .from('sessions')
        .select(`
          id,
          created_at,
          status,
          memo,
          media_url,
          analysis_time,
          answer_time,
          question_id
        `)
        .eq('id', id)
        .eq('student_id', user.id)
        .single()

      if (sessionError || !sessionData) {
        console.error('Error fetching session:', sessionError)
        router.push('/mypage')
        return
      }

      // 2. 질문 정보 가져오기
      let questionData = null
      if (sessionData.question_id) {
        const { data: qData } = await supabase
          .from('questions')
          .select('id, title, year, stream, content, admission_type, university_id')
          .eq('id', sessionData.question_id)
          .single()
        
        if (qData) {
          // 3. 대학 정보 가져오기
          let universityData = null
          if (qData.university_id) {
            const { data: uData } = await supabase
              .from('universities')
              .select('name')
              .eq('id', qData.university_id)
              .single()
            universityData = uData
          }
          
          questionData = {
            ...qData,
            universities: universityData
          }
        }
      }

      // 4. 피드백 정보 가져오기
      const { data: feedbacksData } = await supabase
        .from('feedbacks')
        .select('id, comment, created_at, mentor_id')
        .eq('session_id', id)
        .order('created_at', { ascending: false })

      // 5. 피드백의 멘토 정보 가져오기
      const feedbacksWithMentor = await Promise.all(
        (feedbacksData || []).map(async (feedback) => {
          let mentorProfile = null
          if (feedback.mentor_id) {
            const { data: profileData } = await supabase
              .from('profiles')
              .select('name')
              .eq('id', feedback.mentor_id)
              .single()
            mentorProfile = profileData
          }
          return {
            ...feedback,
            profiles: mentorProfile
          }
        })
      )

      const result: SessionDetail = {
        id: sessionData.id,
        created_at: sessionData.created_at,
        status: sessionData.status,
        memo: sessionData.memo,
        media_url: sessionData.media_url,
        analysis_time: sessionData.analysis_time,
        answer_time: sessionData.answer_time,
        questions: questionData as SessionDetail['questions'],
        feedbacks: feedbacksWithMentor
      }

      setSession(result)
      setLoading(false)
    }

    fetchSession()
  }, [id, router])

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

  if (!session) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main className="container mx-auto px-4 py-8">
          <Card>
            <CardContent className="flex items-center justify-center py-12">
              <p className="text-muted-foreground">세션 정보를 불러올 수 없습니다.</p>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  const StatusIcon = statusConfig[session.status]?.icon || AlertCircle

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <main className="container max-w-4xl mx-auto px-4 py-8">
        <Button
          variant="ghost"
          className="mb-6"
          onClick={() => router.back()}
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          돌아가기
        </Button>

        <div className="space-y-6">
          {/* Status & Date */}
          <div className="flex items-center justify-between flex-wrap gap-4">
            <Badge 
              variant={statusConfig[session.status]?.variant || 'outline'}
              className="text-sm py-1 px-3"
            >
              <StatusIcon className="h-4 w-4 mr-1" />
              {statusConfig[session.status]?.label || session.status}
            </Badge>
            <p className="text-sm text-muted-foreground flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              {format(new Date(session.created_at), 'yyyy년 M월 d일 HH:mm', { locale: ko })}
            </p>
          </div>

          {/* Question Info */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap gap-2 mb-2">
                {session.questions?.universities && (
                  <Badge variant="outline">{session.questions.universities.name}</Badge>
                )}
                <Badge variant="secondary">{session.questions?.year}학년도</Badge>
                <Badge variant="secondary">
                  {streamLabels[session.questions?.stream] || session.questions?.stream}
                </Badge>
                <Badge variant="outline" className="text-muted-foreground">
                  {session.questions?.admission_type}
                </Badge>
              </div>
              <CardTitle className="text-xl">{session.questions?.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="bg-muted/50 rounded-lg p-4 max-h-60 overflow-y-auto">
                <p className="text-sm whitespace-pre-wrap leading-relaxed">
                  {session.questions?.content}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Time Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Clock className="h-5 w-5" />
                시간 설정
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <p className="text-2xl font-bold text-primary">
                    {Math.floor(session.analysis_time / 60)}분
                  </p>
                  <p className="text-sm text-muted-foreground">분석 시간</p>
                </div>
                <div className="text-center p-4 bg-muted/50 rounded-lg">
                  <p className="text-2xl font-bold text-primary">
                    {Math.floor(session.answer_time / 60)}분
                  </p>
                  <p className="text-sm text-muted-foreground">답변 시간</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Recording Video */}
          {session.media_url && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Video className="h-5 w-5" />
                  녹화 영상
                </CardTitle>
              </CardHeader>
              <CardContent>
                <video
                  src={session.media_url}
                  controls
                  className="w-full rounded-lg bg-black"
                  style={{ maxHeight: '400px' }}
                >
                  브라우저가 비디오 재생을 지원하지 않습니다.
                </video>
              </CardContent>
            </Card>
          )}

          {/* Memo */}
          {session.memo && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  작성한 메모
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-muted/50 rounded-lg p-4">
                  <p className="whitespace-pre-wrap text-foreground">
                    {session.memo}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Feedback */}
          {session.feedbacks && session.feedbacks.length > 0 && (
            <Card className="border-green-200 bg-green-50/50 dark:border-green-900 dark:bg-green-950/20">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2 text-green-700 dark:text-green-400">
                  <MessageSquare className="h-5 w-5" />
                  멘토 피드백
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {session.feedbacks.map((feedback) => (
                  <div key={feedback.id} className="bg-white dark:bg-background rounded-lg p-4 border">
                    <div className="flex items-center justify-between mb-3">
                      <p className="font-medium text-sm">
                        {feedback.profiles?.name || '멘토'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(feedback.created_at), 'yyyy.M.d HH:mm', { locale: ko })}
                      </p>
                    </div>
                    <p className="whitespace-pre-wrap text-foreground">
                      {feedback.comment}
                    </p>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <div className="flex gap-4">
            <Link href={`/simulation/${session.questions?.id}`} className="flex-1">
              <Button variant="outline" className="w-full">
                <Play className="h-4 w-4 mr-2" />
                다시 연습하기
              </Button>
            </Link>
            <Link href="/mypage" className="flex-1">
              <Button className="w-full">
                마이페이지로
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  )
}
