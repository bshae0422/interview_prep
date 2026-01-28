'use client'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'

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

interface PassageModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  question: Question
  university: University | null
}

const streamLabels: Record<string, string> = {
  HUMANITIES: '인문계열',
  SOCIAL: '사회계열',
  NATURAL: '자연계열',
}

export function PassageModal({ open, onOpenChange, question, university }: PassageModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="text-xl pr-8">{question.title}</DialogTitle>
          <div className="flex flex-wrap gap-2 pt-2">
            {university && (
              <Badge variant="outline">{university.name}</Badge>
            )}
            <Badge variant="secondary">{question.year}학년도</Badge>
            <Badge variant="secondary">
              {streamLabels[question.stream] || question.stream}
            </Badge>
          </div>
        </DialogHeader>
        
        <div className="flex-1 overflow-y-auto pr-2">
          <div className="space-y-6 pb-4">
            {/* Full Content */}
            <div>
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                제시문 및 문항
              </h3>
              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                  {question.content}
                </p>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
