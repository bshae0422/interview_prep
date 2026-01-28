'use client'

import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { SimulationSetup } from '@/components/simulation/simulation-setup'
import { SimulationAnalysis } from '@/components/simulation/simulation-analysis'
import { SimulationAnswer } from '@/components/simulation/simulation-answer'
import { SimulationComplete } from '@/components/simulation/simulation-complete'
import { Navigation } from '@/components/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AlertCircle } from 'lucide-react'
import Link from 'next/link'

interface Question {
  id: string
  title: string
  year: number
  stream: string
  content: string
  admission_type: string
  universities: {
    id: string
    name: string
  } | null
}

type SimulationPhase = 'setup' | 'analysis' | 'answer' | 'complete'

interface SessionData {
  id: string
  memo: string
  mediaUrl: string | null
}

export default function SimulationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)
  const router = useRouter()
  const [question, setQuestion] = useState<Question | null>(null)
  const [loading, setLoading] = useState(true)
  const [phase, setPhase] = useState<SimulationPhase>('setup')
  const [analysisTime, setAnalysisTime] = useState(600) // 10 minutes default
  const [answerTime, setAnswerTime] = useState(300) // 5 minutes default
  const [memo, setMemo] = useState('')
  const [sessionData, setSessionData] = useState<SessionData | null>(null)
  const [userRole, setUserRole] = useState<string | null>(null)
  const [accessDenied, setAccessDenied] = useState(false)

  useEffect(() => {
    async function fetchData() {
      const supabase = createClient()

      // Check user role
      const { data: { user } } = await supabase.auth.getUser()
      
      if (user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', user.id)
          .single()
        
        if (profile?.role === 'MENTOR' || profile?.role === 'ADMIN') {
          setUserRole(profile.role)
          setAccessDenied(true)
          setLoading(false)
          return
        }
        setUserRole(profile?.role || null)
      }

      // Fetch question
      const { data, error } = await supabase
        .from('questions')
        .select(`
          *,
          universities (
            id,
            name
          )
        `)
        .eq('id', id)
        .single()

      if (error || !data) {
        console.error('Error fetching question:', error)
        router.push('/simulation')
        return
      }

      setQuestion(data)
      setLoading(false)
    }

    fetchData()
  }, [id, router])

  const handleStartSimulation = (settings: { analysisTime: number; answerTime: number }) => {
    setAnalysisTime(settings.analysisTime)
    setAnswerTime(settings.answerTime)
    setPhase('analysis')
  }

  const handleAnalysisComplete = (memoText: string) => {
    setMemo(memoText)
    setPhase('answer')
  }

  const handleAnswerComplete = async (mediaUrl: string | null) => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    
    let sessionId = ''
    
    // Only save session if user is logged in
    if (user && question) {
      console.log('Saving session for user:', user.id, 'question:', question.id)
      
      const { data: session, error } = await supabase
        .from('sessions')
        .insert({
          student_id: user.id,
          question_id: question.id,
          memo: memo,
          media_url: mediaUrl,
          analysis_time: analysisTime,
          answer_time: answerTime,
          status: 'COMPLETED'
        })
        .select()
        .single()

      if (error) {
        console.error('Error saving session:', error)
        alert('세션 저장 중 오류가 발생했습니다: ' + error.message)
      } else {
        console.log('Session saved successfully:', session)
        sessionId = session?.id || ''
      }
    } else {
      console.log('User not logged in, session not saved')
    }

    setSessionData({
      id: sessionId,
      memo: memo,
      mediaUrl: mediaUrl
    })
    setPhase('complete')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="flex items-center justify-center h-[calc(100vh-64px)]">
          <div className="animate-pulse text-muted-foreground">로딩 중...</div>
        </div>
      </div>
    )
  }

  // MENTOR access denied
  if (accessDenied) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <main className="container max-w-2xl mx-auto py-16 px-4">
          <Card className="text-center">
            <CardHeader>
              <div className="mx-auto w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mb-4">
                <AlertCircle className="h-8 w-8 text-destructive" />
              </div>
              <CardTitle className="text-2xl">접근이 제한되었습니다</CardTitle>
              <CardDescription className="text-base">
                멘토 계정은 모의면접 기능을 이용할 수 없습니다.
                <br />
                멘토는 학생들의 피드백 요청에 응답하는 역할을 담당합니다.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 max-w-xs mx-auto">
              <Link href="/mypage">
                <Button className="w-full">마이페이지로 이동</Button>
              </Link>
              <Link href="/questions">
                <Button variant="outline" className="w-full">문제 은행 둘러보기</Button>
              </Link>
            </CardContent>
          </Card>
        </main>
      </div>
    )
  }

  if (!question) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="flex items-center justify-center h-[calc(100vh-64px)]">
          <div className="animate-pulse text-muted-foreground">로딩 중...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {phase === 'setup' && (
        <>
          <Navigation />
          <SimulationSetup 
            question={question} 
            onStart={handleStartSimulation} 
          />
        </>
      )}
      
      {phase === 'analysis' && (
        <SimulationAnalysis
          question={question}
          timeLimit={analysisTime}
          onComplete={handleAnalysisComplete}
        />
      )}
      
      {phase === 'answer' && (
        <SimulationAnswer
          question={question}
          memo={memo}
          timeLimit={answerTime}
          onComplete={handleAnswerComplete}
        />
      )}
      
      {phase === 'complete' && sessionData && (
        <>
          <Navigation />
          <SimulationComplete
            question={question}
            sessionData={sessionData}
          />
        </>
      )}
    </div>
  )
}
