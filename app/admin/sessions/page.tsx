'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Video, Search, Loader2, Eye, MessageSquare } from 'lucide-react'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'

interface Session {
  id: string
  created_at: string
  status: string
  memo: string | null
  media_url: string | null
  analysis_time: number
  answer_time: number
  student_id: string
  question_id: string
  profiles?: { name: string | null; email: string | null } | null
  questions?: { title: string; universities?: { name: string } | null } | null
  feedbacks?: { 
    id: string
    comment: string
    created_at: string
    mentor_id: string
    mentor?: { name: string | null; email: string | null } | null
  }[]
}

const statusLabels: Record<string, { label: string; variant: 'default' | 'secondary' | 'outline' }> = {
  DRAFT: { label: '임시저장', variant: 'outline' },
  COMPLETED: { label: '완료', variant: 'secondary' },
  FEEDBACK_REQUESTED: { label: '피드백 요청', variant: 'default' },
}

export default function SessionsPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [selectedSession, setSelectedSession] = useState<Session | null>(null)

  const fetchSessions = async () => {
    const supabase = createClient()

    // Fetch all sessions
    const { data: sessionsData, error } = await supabase
      .from('sessions')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching sessions:', error)
      setLoading(false)
      return
    }

    // Enrich with related data
    const enrichedSessions = await Promise.all(
      (sessionsData || []).map(async (session) => {
        // Get student profile
        const { data: profile } = await supabase
          .from('profiles')
          .select('name, email')
          .eq('id', session.student_id)
          .single()

        // Get question
        let question = null
        if (session.question_id) {
          const { data: qData } = await supabase
            .from('questions')
            .select('title, university_id')
            .eq('id', session.question_id)
            .single()
          
          if (qData) {
            let university = null
            if (qData.university_id) {
              const { data: uData } = await supabase
                .from('universities')
                .select('name')
                .eq('id', qData.university_id)
                .single()
              university = uData
            }
            question = { ...qData, universities: university }
          }
        }

        // Get feedbacks with mentor info
        const { data: feedbacksRaw } = await supabase
          .from('feedbacks')
          .select('id, comment, created_at, mentor_id')
          .eq('session_id', session.id)

        // Get mentor profiles for feedbacks
        const feedbacks = await Promise.all(
          (feedbacksRaw || []).map(async (fb) => {
            const { data: mentorProfile } = await supabase
              .from('profiles')
              .select('name, email')
              .eq('id', fb.mentor_id)
              .single()
            
            return {
              ...fb,
              mentor: mentorProfile
            }
          })
        )

        return {
          ...session,
          profiles: profile,
          questions: question,
          feedbacks,
        }
      })
    )

    setSessions(enrichedSessions)
    setLoading(false)
  }

  useEffect(() => {
    fetchSessions()
  }, [])

  const filteredSessions = sessions.filter(s => {
    const matchesSearch = 
      s.profiles?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.profiles?.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.questions?.title?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter
    return matchesSearch && matchesStatus
  })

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
        <h1 className="text-3xl font-bold flex items-center gap-3">
          <Video className="h-8 w-8" />
          세션 관리
        </h1>
        <p className="text-muted-foreground mt-1">
          전체 모의면접 세션을 확인하고 관리합니다.
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-4 justify-between">
            <div>
              <CardTitle>세션 목록</CardTitle>
              <CardDescription>
                총 {filteredSessions.length}개의 세션
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="학생 또는 문제 검색"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 w-64"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="상태 필터" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">전체</SelectItem>
                  <SelectItem value="DRAFT">임시저장</SelectItem>
                  <SelectItem value="COMPLETED">완료</SelectItem>
                  <SelectItem value="FEEDBACK_REQUESTED">피드백 요청</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>학생</TableHead>
                <TableHead>문제</TableHead>
                <TableHead>상태</TableHead>
                <TableHead>피드백</TableHead>
                <TableHead>일시</TableHead>
                <TableHead className="text-right">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSessions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    세션이 없습니다.
                  </TableCell>
                </TableRow>
              ) : (
                filteredSessions.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{session.profiles?.name || '-'}</p>
                        <p className="text-xs text-muted-foreground">
                          {session.profiles?.email || '-'}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-xs">
                        <p className="truncate">{session.questions?.title || '-'}</p>
                        {session.questions?.universities && (
                          <Badge variant="outline" className="text-xs mt-1">
                            {session.questions.universities.name}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={statusLabels[session.status]?.variant || 'outline'}>
                        {statusLabels[session.status]?.label || session.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {session.feedbacks && session.feedbacks.length > 0 ? (
                        <Badge variant="secondary" className="gap-1">
                          <MessageSquare className="h-3 w-3" />
                          {session.feedbacks.length}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">없음</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {format(new Date(session.created_at), 'yyyy.MM.dd HH:mm', { locale: ko })}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedSession(session)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        상세
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Session Detail Dialog */}
      <Dialog open={!!selectedSession} onOpenChange={() => setSelectedSession(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>세션 상세 정보</DialogTitle>
            <DialogDescription>
              {selectedSession?.profiles?.name || '학생'}의 모의면접 세션
            </DialogDescription>
          </DialogHeader>
          
          {selectedSession && (
            <div className="space-y-6 py-4">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">학생</label>
                  <p className="font-medium">{selectedSession.profiles?.name || '-'}</p>
                  <p className="text-sm text-muted-foreground">{selectedSession.profiles?.email}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">상태</label>
                  <div className="mt-1">
                    <Badge variant={statusLabels[selectedSession.status]?.variant}>
                      {statusLabels[selectedSession.status]?.label}
                    </Badge>
                  </div>
                </div>
              </div>

              {/* Question Info */}
              <div>
                <label className="text-sm font-medium text-muted-foreground">문제</label>
                <Card className="mt-2">
                  <CardContent className="pt-4">
                    <p className="font-medium">{selectedSession.questions?.title}</p>
                    {selectedSession.questions?.universities && (
                      <Badge variant="outline" className="mt-2">
                        {selectedSession.questions.universities.name}
                      </Badge>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Time Settings */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-muted-foreground">분석 시간</label>
                  <p className="font-medium">{Math.floor(selectedSession.analysis_time / 60)}분</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-muted-foreground">답변 시간</label>
                  <p className="font-medium">{Math.floor(selectedSession.answer_time / 60)}분</p>
                </div>
              </div>

              {/* Recording */}
              {selectedSession.media_url && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">녹화 영상</label>
                  <video
                    src={selectedSession.media_url}
                    controls
                    className="w-full rounded-lg bg-black mt-2"
                    style={{ maxHeight: '300px' }}
                  />
                </div>
              )}

              {/* Memo */}
              {selectedSession.memo && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">메모</label>
                  <Card className="mt-2">
                    <CardContent className="pt-4">
                      <p className="whitespace-pre-wrap text-sm">{selectedSession.memo}</p>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Feedbacks */}
              {selectedSession.feedbacks && selectedSession.feedbacks.length > 0 && (
                <div>
                  <label className="text-sm font-medium text-muted-foreground">피드백</label>
                  <div className="space-y-2 mt-2">
                    {selectedSession.feedbacks.map(fb => (
                      <Card key={fb.id}>
                        <CardContent className="pt-4">
                          {/* 멘토 정보 */}
                          <div className="flex items-center gap-2 mb-3 pb-2 border-b">
                            <Badge variant="outline" className="text-xs">멘토</Badge>
                            <span className="font-medium text-sm">
                              {fb.mentor?.name || '알 수 없음'}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              ({fb.mentor?.email || fb.mentor_id})
                            </span>
                          </div>
                          <p className="text-sm whitespace-pre-wrap">{fb.comment}</p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {format(new Date(fb.created_at), 'yyyy.MM.dd HH:mm', { locale: ko })}
                          </p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
