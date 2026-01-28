'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { toast } from 'sonner'
import { CheckCircle, Home, RotateCcw, MessageSquare, BookOpen, Send } from 'lucide-react'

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

interface SessionData {
  id: string
  memo: string
  mediaUrl: string | null
}

interface SimulationCompleteProps {
  question: Question
  sessionData: SessionData
}

const streamLabels: Record<string, string> = {
  HUMANITIES: '인문계열',
  SOCIAL: '사회계열',
  NATURAL: '자연계열',
}

export function SimulationComplete({ question, sessionData }: SimulationCompleteProps) {
  const router = useRouter()
  const [showFeedbackDialog, setShowFeedbackDialog] = useState(false)
  const [feedbackNote, setFeedbackNote] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleRequestFeedback = async () => {
    if (!sessionData.id) {
      toast.error('세션 정보를 찾을 수 없습니다.')
      return
    }

    setIsSubmitting(true)
    const supabase = createClient()

    const { error } = await supabase
      .from('sessions')
      .update({ 
        status: 'FEEDBACK_REQUESTED'
      })
      .eq('id', sessionData.id)

    setIsSubmitting(false)

    if (error) {
      console.error('Error requesting feedback:', error)
      toast.error('피드백 요청 중 오류가 발생했습니다.')
      return
    }

    toast.success('멘토에게 피드백을 요청했습니다.')
    setShowFeedbackDialog(false)
  }

  return (
    <main className="container max-w-4xl mx-auto py-8 px-4">
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent/10 mb-4">
          <CheckCircle className="h-8 w-8 text-accent" />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-2">
          모의 면접을 완료했습니다!
        </h1>
        <p className="text-muted-foreground">
          수고하셨습니다. 아래에서 결과를 확인하세요.
        </p>
      </div>

      <div className="space-y-6">
        {/* Question Summary */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap gap-2 mb-2">
              {question.universities && (
                <Badge variant="outline">{question.universities.name}</Badge>
              )}
              <Badge variant="secondary">{question.year}학년도</Badge>
              <Badge variant="secondary">
                {streamLabels[question.stream] || question.stream}
              </Badge>
            </div>
            <CardTitle>{question.title}</CardTitle>
          </CardHeader>
        </Card>

        {/* Memo Review */}
        {sessionData.memo && (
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
                  {sessionData.memo}
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">다음 단계</CardTitle>
            <CardDescription>
              멘토에게 피드백을 요청하거나 다른 문제를 연습해보세요.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Button 
                variant="default"
                className="w-full"
                onClick={() => setShowFeedbackDialog(true)}
              >
                <MessageSquare className="h-4 w-4 mr-2" />
                피드백 요청
              </Button>
              <Button 
                variant="outline"
                className="w-full bg-transparent"
                onClick={() => router.push(`/simulation/${question.id}`)}
              >
                <RotateCcw className="h-4 w-4 mr-2" />
                다시 연습하기
              </Button>
              <Button 
                variant="outline"
                className="w-full bg-transparent"
                onClick={() => router.push('/questions')}
              >
                <Home className="h-4 w-4 mr-2" />
                문제 목록으로
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Tips */}
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-lg">자가 점검 체크리스트</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              <li className="flex items-start gap-2">
                <span className="shrink-0 w-5 h-5 rounded bg-primary/10 text-primary text-xs flex items-center justify-center">1</span>
                <span>제시문의 핵심 논점을 파악하고 답변에 반영했는가?</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="shrink-0 w-5 h-5 rounded bg-primary/10 text-primary text-xs flex items-center justify-center">2</span>
                <span>답변 구조가 논리적이고 일관성 있게 전개되었는가?</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="shrink-0 w-5 h-5 rounded bg-primary/10 text-primary text-xs flex items-center justify-center">3</span>
                <span>구체적인 예시나 근거를 들어 주장을 뒷받침했는가?</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="shrink-0 w-5 h-5 rounded bg-primary/10 text-primary text-xs flex items-center justify-center">4</span>
                <span>시간 배분을 효과적으로 했는가?</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="shrink-0 w-5 h-5 rounded bg-primary/10 text-primary text-xs flex items-center justify-center">5</span>
                <span>비언어적 표현(시선, 표정, 자세)이 적절했는가?</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* Feedback Request Dialog */}
      <AlertDialog open={showFeedbackDialog} onOpenChange={setShowFeedbackDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>멘토 피드백 요청</AlertDialogTitle>
            <AlertDialogDescription>
              멘토에게 이 면접 세션에 대한 피드백을 요청합니다. 
              추가로 전달하고 싶은 내용이 있으면 아래에 작성해주세요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea
            value={feedbackNote}
            onChange={(e) => setFeedbackNote(e.target.value)}
            placeholder="특별히 피드백 받고 싶은 부분이 있다면 작성해주세요. (선택사항)"
            className="min-h-[100px]"
          />
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={handleRequestFeedback} disabled={isSubmitting}>
              <Send className="h-4 w-4 mr-2" />
              {isSubmitting ? '요청 중...' : '피드백 요청'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  )
}
