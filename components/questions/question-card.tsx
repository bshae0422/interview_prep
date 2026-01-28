'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { PassageModal } from './passage-modal'
import { ScrapButton } from './scrap-button'
import { BookOpen, Play } from 'lucide-react'

interface Question {
  id: string
  title: string
  year: number
  stream: string
  content: string
  admission_type: string
}

interface University {
  id: string
  name: string
}

interface QuestionCardProps {
  question: Question
  university: University | null
}

const streamLabels: Record<string, string> = {
  HUMANITIES: '인문계열',
  SOCIAL: '사회계열',
  NATURAL: '자연계열',
}

export function QuestionCard({ question, university }: QuestionCardProps) {
  const [showPassage, setShowPassage] = useState(false)

  return (
    <>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <CardTitle className="text-lg leading-tight mb-2">
                {question.title}
              </CardTitle>
              <div className="flex flex-wrap gap-2">
                {university && (
                  <Badge variant="outline">{university.name}</Badge>
                )}
                <Badge variant="secondary">{question.year}학년도</Badge>
                <Badge variant="secondary">
                  {streamLabels[question.stream] || question.stream}
                </Badge>
                <Badge variant="outline" className="text-muted-foreground">
                  {question.admission_type}
                </Badge>
              </div>
            </div>
            <ScrapButton questionId={question.id} />
          </div>
        </CardHeader>
<CardContent>
          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
            {question.content.substring(0, 200)}...
          </p>
          
          <div className="flex items-center justify-end">
            
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowPassage(true)}
              >
                <BookOpen className="h-4 w-4 mr-1" />
                제시문 보기
              </Button>
              <Link href={`/simulation/${question.id}`}>
                <Button size="sm">
                  <Play className="h-4 w-4 mr-1" />
                  모의 면접
                </Button>
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>

      <PassageModal
        open={showPassage}
        onOpenChange={setShowPassage}
        question={question}
        university={university}
      />
    </>
  )
}
