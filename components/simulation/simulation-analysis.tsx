'use client'

import { useState, useEffect, useCallback } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
// ScrollArea 제거 - 기본 CSS overflow 사용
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
import { Clock, ArrowRight, AlertTriangle } from 'lucide-react'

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

interface SimulationAnalysisProps {
  question: Question
  timeLimit: number
  onComplete: (memo: string) => void
}

const streamLabels: Record<string, string> = {
  HUMANITIES: '인문계열',
  SOCIAL: '사회계열',
  NATURAL: '자연계열',
}

export function SimulationAnalysis({ question, timeLimit, onComplete }: SimulationAnalysisProps) {
  const [timeLeft, setTimeLeft] = useState(timeLimit)
  const [memo, setMemo] = useState('')
  const [showWarning, setShowWarning] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const formatTime = useCallback((seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }, [])

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          onComplete(memo)
          return 0
        }
        // Show warning at 1 minute
        if (prev === 60) {
          setShowWarning(true)
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [memo, onComplete])

  const handleComplete = () => {
    setShowConfirm(true)
  }

  const confirmComplete = () => {
    onComplete(memo)
  }

  const timePercentage = (timeLeft / timeLimit) * 100
  const isLowTime = timeLeft <= 60

  return (
    <div className="min-h-screen bg-background">
      {/* Fixed Timer Header */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-background border-b">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-primary">
                분석 단계
              </Badge>
              <span className="text-sm text-muted-foreground hidden sm:inline">
                {question.title}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                isLowTime ? 'bg-destructive/10 text-destructive' : 'bg-primary/10 text-primary'
              }`}>
                <Clock className="h-5 w-5" />
                <span className="text-xl font-mono font-bold">
                  {formatTime(timeLeft)}
                </span>
              </div>
              <Button onClick={handleComplete}>
                다음 단계로
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
          {/* Progress bar */}
          <div className="mt-2 h-1 bg-muted rounded-full overflow-hidden">
            <div 
              className={`h-full transition-all duration-1000 ${
                isLowTime ? 'bg-destructive' : 'bg-primary'
              }`}
              style={{ width: `${timePercentage}%` }}
            />
          </div>
        </div>
      </header>

      {/* Main Content - Split View */}
      <main className="pt-20 h-screen">
        <div className="h-[calc(100vh-80px)] grid grid-cols-1 lg:grid-cols-2 gap-0">
          {/* Left: Passage */}
          <div className="border-r h-full overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b bg-muted/30 flex-shrink-0">
              <div className="flex flex-wrap gap-2 mb-2">
                {question.universities && (
                  <Badge variant="outline">{question.universities.name}</Badge>
                )}
                <Badge variant="secondary">{question.year}학년도</Badge>
                <Badge variant="secondary">
                  {streamLabels[question.stream] || question.stream}
                </Badge>
              </div>
              <p className="text-sm text-muted-foreground">제시문 및 문제</p>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              <div className="prose prose-sm max-w-none">
                {/* 문제 제목 */}
                <h2 className="text-lg font-bold text-foreground mb-4 pb-2 border-b">
                  {question.title}
                </h2>
                {/* 제시문 및 문제 내용 */}
                <div className="whitespace-pre-wrap text-foreground leading-relaxed">
                  {question.content}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Memo */}
          <div className="h-full overflow-hidden flex flex-col">
            <div className="px-4 py-3 border-b bg-muted/30 flex-shrink-0">
              <h2 className="font-semibold text-foreground">메모</h2>
              <p className="text-sm text-muted-foreground">
                핵심 키워드와 답변 구조를 정리하세요
              </p>
            </div>
            <div className="flex-1 p-4 overflow-hidden">
              <Textarea
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="제시문의 핵심 내용, 논점, 답변 방향 등을 자유롭게 메모하세요..."
                className="h-full resize-none text-base overflow-y-auto"
              />
            </div>
          </div>
        </div>
      </main>

      {/* Warning Dialog */}
      <AlertDialog open={showWarning} onOpenChange={setShowWarning}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              1분 남았습니다
            </AlertDialogTitle>
            <AlertDialogDescription>
              분석 시간이 1분 남았습니다. 메모를 정리하고 다음 단계를 준비하세요.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction>확인</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Confirm Dialog */}
      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>답변 단계로 넘어가시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              분석 단계가 종료되고 카메라 녹화가 시작됩니다. 
              작성한 메모는 답변 단계에서 참고할 수 있습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={confirmComplete}>
              답변 시작
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
