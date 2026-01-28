'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { ArrowLeft, Clock, BookOpen, Play } from 'lucide-react'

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

interface SimulationSetupProps {
  question: Question
  onStart: (settings: { analysisTime: number; answerTime: number }) => void
}

const streamLabels: Record<string, string> = {
  HUMANITIES: '인문계열',
  SOCIAL: '사회계열',
  NATURAL: '자연계열',
}

export function SimulationSetup({ question, onStart }: SimulationSetupProps) {
  const router = useRouter()
  const [analysisTime, setAnalysisTime] = useState(600) // 10 minutes
  const [answerTime, setAnswerTime] = useState(300) // 5 minutes

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    return `${mins}분`
  }

  return (
    <main className="container max-w-4xl mx-auto py-8 px-4">
      <Button
        variant="ghost"
        className="mb-6"
        onClick={() => router.back()}
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        돌아가기
      </Button>

      <div className="space-y-6">
        {/* Question Info */}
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
              <Badge variant="outline" className="text-muted-foreground">
                {question.admission_type}
              </Badge>
            </div>
            <CardTitle className="text-2xl">{question.title}</CardTitle>
            <CardDescription>
              모의 면접을 시작하기 전에 시간 설정을 확인하세요.
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Time Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="h-5 w-5" />
              시간 설정
            </CardTitle>
            <CardDescription>
              분석 시간과 답변 시간을 설정하세요. 실제 면접 환경에 맞게 조절할 수 있습니다.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Analysis Time */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  제시문 분석 시간
                </Label>
                <span className="text-lg font-semibold text-primary">
                  {formatTime(analysisTime)}
                </span>
              </div>
              <Slider
                value={[analysisTime]}
                onValueChange={([value]) => setAnalysisTime(value)}
                min={300}
                max={1200}
                step={60}
                className="w-full"
              />
              <p className="text-sm text-muted-foreground">
                제시문을 읽고 메모를 작성하는 시간입니다.
              </p>
            </div>

            {/* Answer Time */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-2">
                  <Play className="h-4 w-4 text-accent" />
                  답변 시간
                </Label>
                <span className="text-lg font-semibold text-accent">
                  {formatTime(answerTime)}
                </span>
              </div>
              <Slider
                value={[answerTime]}
                onValueChange={([value]) => setAnswerTime(value)}
                min={180}
                max={600}
                step={30}
                className="w-full"
              />
              <p className="text-sm text-muted-foreground">
                카메라 앞에서 답변을 녹화하는 시간입니다.
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Instructions */}
        <Card className="border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-lg">면접 진행 안내</CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-3 text-sm">
              <li className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center">
                  1
                </span>
                <span className="text-foreground pt-0.5">
                  <strong>분석 단계:</strong> 제시문을 읽고 메모를 작성합니다. 설정한 시간이 지나면 자동으로 다음 단계로 넘어갑니다.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center">
                  2
                </span>
                <span className="text-foreground pt-0.5">
                  <strong>답변 단계:</strong> 카메라를 통해 답변을 녹화합니다. 작성한 메모를 참고할 수 있습니다.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="shrink-0 w-6 h-6 rounded-full bg-primary text-primary-foreground text-sm font-medium flex items-center justify-center">
                  3
                </span>
                <span className="text-foreground pt-0.5">
                  <strong>완료:</strong> 녹화 영상을 확인하고, 필요시 멘토에게 피드백을 요청할 수 있습니다.
                </span>
              </li>
            </ol>
          </CardContent>
        </Card>

        {/* Start Button */}
        <div className="flex justify-center">
          <Button 
            size="lg" 
            className="px-8"
            onClick={() => onStart({ analysisTime, answerTime })}
          >
            <Play className="h-5 w-5 mr-2" />
            모의 면접 시작
          </Button>
        </div>
      </div>
    </main>
  )
}
