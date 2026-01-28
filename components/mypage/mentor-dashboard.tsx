'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { 
  MessageSquare, 
  Clock, 
  User,
  Send,
  CheckCircle,
  Loader2,
  BookOpen,
  FileText,
  Video
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { ko } from 'date-fns/locale'
import { toast } from 'sonner'

interface FeedbackRequest {
  id: string
  created_at: string
  status: string
  memo: string | null
  media_url: string | null
  analysis_time: number
  answer_time: number
  profiles: {
    name: string | null
  } | null
  questions: {
    id: string
    title: string
    year: number
    stream: string
    content: string
    universities: {
      name: string
    } | null
  }
}

interface SentFeedback {
  id: string
  created_at: string
  comment: string
  sessions: {
    id: string
    profiles: {
      name: string | null
    } | null
    questions: {
      title: string
    }
  }
}

const streamLabels: Record<string, string> = {
  HUMANITIES: '인문계열',
  SOCIAL: '사회계열',
  NATURAL: '자연계열',
}

export function MentorDashboard() {
  const [feedbackRequests, setFeedbackRequests] = useState<FeedbackRequest[]>([])
  const [sentFeedbacks, setSentFeedbacks] = useState<SentFeedback[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedSession, setSelectedSession] = useState<FeedbackRequest | null>(null)
  const [feedbackText, setFeedbackText] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const fetchData = async () => {
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) return

    // Fetch feedback requests (sessions with FEEDBACK_REQUESTED status)
    const { data: requestsData, error: requestsError } = await supabase
      .from('sessions')
      .select(`
        id,
        created_at,
        status,
        memo,
        media_url,
        analysis_time,
        answer_time,
        student_id,
        question_id
      `)
      .eq('status', 'FEEDBACK_REQUESTED')
      .order('created_at', { ascending: false })

    if (requestsError) {
      console.error('Error fetching feedback requests:', JSON.stringify(requestsError, null, 2))
    }

    // 이미 피드백이 있는 세션 ID 목록 가져오기
    const { data: existingFeedbacks } = await supabase
      .from('feedbacks')
      .select('session_id')

    const feedbackSessionIds = new Set((existingFeedbacks || []).map(f => f.session_id))
    
    // 피드백이 없는 세션만 필터링
    const filteredRequests = (requestsData || []).filter(
      session => !feedbackSessionIds.has(session.id)
    )
    
    console.log('Feedback requests (filtered):', filteredRequests.length)

    // 각 세션에 대해 프로필과 질문 정보 추가로 가져오기
    const enrichedRequests = await Promise.all(
      filteredRequests.map(async (session) => {
        // 학생 프로필 가져오기 (이름만, 이메일은 개인정보 보호)
        const { data: profileData } = await supabase
          .from('profiles')
          .select('name')
          .eq('id', session.student_id)
          .single()

        // 질문 정보 가져오기
        const { data: questionData } = await supabase
          .from('questions')
          .select(`
            id,
            title,
            year,
            stream,
            content,
            university_id
          `)
          .eq('id', session.question_id)
          .single()

        // 대학 정보 가져오기
        let universityData = null
        if (questionData?.university_id) {
          const { data: uniData } = await supabase
            .from('universities')
            .select('name')
            .eq('id', questionData.university_id)
            .single()
          universityData = uniData
        }

        return {
          ...session,
          profiles: profileData,
          questions: questionData ? {
            ...questionData,
            universities: universityData
          } : null
        }
      })
    )

    // Fetch sent feedbacks
    const { data: feedbacksData, error: feedbacksError } = await supabase
      .from('feedbacks')
      .select('id, created_at, comment, session_id')
      .eq('mentor_id', user.id)
      .order('created_at', { ascending: false })

    if (feedbacksError) {
      console.error('Error fetching feedbacks:', JSON.stringify(feedbacksError, null, 2))
    }

    // 피드백에 세션 정보 추가
    const enrichedFeedbacks = await Promise.all(
      (feedbacksData || []).map(async (feedback) => {
        const { data: sessionData } = await supabase
          .from('sessions')
          .select('id, student_id, question_id')
          .eq('id', feedback.session_id)
          .single()

        let profileData = null
        let questionData = null

        if (sessionData) {
          const { data: pData } = await supabase
            .from('profiles')
            .select('name')
            .eq('id', sessionData.student_id)
            .single()
          profileData = pData

          const { data: qData } = await supabase
            .from('questions')
            .select('title')
            .eq('id', sessionData.question_id)
            .single()
          questionData = qData
        }

        return {
          ...feedback,
          sessions: sessionData ? {
            id: sessionData.id,
            profiles: profileData,
            questions: questionData
          } : null
        }
      })
    )

    setFeedbackRequests(enrichedRequests as FeedbackRequest[])
    setSentFeedbacks(enrichedFeedbacks as SentFeedback[])
    setLoading(false)
  }

  useEffect(() => {
    fetchData()
  }, [])

  const handleSendFeedback = async () => {
    if (!selectedSession || !feedbackText.trim()) {
      toast.error('피드백 내용을 입력해주세요.')
      return
    }

    setSubmitting(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      toast.error('로그인이 필요합니다.')
      setSubmitting(false)
      return
    }

    // Insert feedback
    const { error: feedbackError } = await supabase
      .from('feedbacks')
      .insert({
        session_id: selectedSession.id,
        mentor_id: user.id,
        comment: feedbackText.trim(),
      })

    if (feedbackError) {
      // UNIQUE 제약조건 위반 (이미 피드백이 있음)
      if (feedbackError.code === '23505') {
        toast.error('이 세션에는 이미 피드백이 전송되었습니다.')
      } else {
        console.error('Error sending feedback:', feedbackError)
        toast.error('피드백 전송에 실패했습니다.')
      }
      setSubmitting(false)
      return
    }

    toast.success('피드백이 전송되었습니다.')
    setSelectedSession(null)
    setFeedbackText('')
    setSubmitting(false)
    fetchData() // Refresh data
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <>
      <Tabs defaultValue="requests" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 max-w-md">
          <TabsTrigger value="requests" className="gap-2">
            <MessageSquare className="h-4 w-4" />
            피드백 요청
            {feedbackRequests.length > 0 && (
              <Badge variant="destructive" className="ml-1">
                {feedbackRequests.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="sent" className="gap-2">
            <CheckCircle className="h-4 w-4" />
            보낸 피드백
          </TabsTrigger>
        </TabsList>

        {/* Feedback Requests Tab */}
        <TabsContent value="requests" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                피드백 요청 목록
              </CardTitle>
              <CardDescription>
                학생들의 모의면접 피드백 요청을 확인하고 피드백을 보내세요.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {feedbackRequests.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">현재 피드백 요청이 없습니다.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {feedbackRequests.map((request) => (
                    <Card key={request.id} className="bg-muted/30">
                      <CardContent className="pt-4">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span className="font-medium">
                                {request.profiles?.name || '익명 학생'}
                              </span>
                            </div>
                            <h4 className="font-medium text-foreground truncate">
                              {request.questions?.title}
                            </h4>
                            <div className="flex flex-wrap gap-2 mt-2">
                              {request.questions?.universities && (
                                <Badge variant="outline" className="text-xs">
                                  {request.questions.universities.name}
                                </Badge>
                              )}
                              <Badge variant="secondary" className="text-xs">
                                {request.questions?.year}학년도
                              </Badge>
                              <Badge variant="secondary" className="text-xs">
                                {streamLabels[request.questions?.stream] || request.questions?.stream}
                              </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {formatDistanceToNow(new Date(request.created_at), { 
                                addSuffix: true, 
                                locale: ko 
                              })}
                            </p>
                          </div>
                          <Button 
                            onClick={() => setSelectedSession(request)}
                          >
                            피드백 작성
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Sent Feedbacks Tab */}
        <TabsContent value="sent" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5" />
                보낸 피드백
              </CardTitle>
              <CardDescription>
                지금까지 작성한 피드백 목록입니다.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {sentFeedbacks.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">아직 보낸 피드백이 없습니다.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {sentFeedbacks.map((feedback) => (
                    <Card key={feedback.id} className="bg-muted/30">
                      <CardContent className="pt-4">
                        <div className="flex items-center gap-2 mb-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm font-medium">
                            {feedback.sessions?.profiles?.name || '학생'}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            · {feedback.sessions?.questions?.title}
                          </span>
                        </div>
                        <p className="text-sm text-foreground line-clamp-3">
                          {feedback.comment}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2">
                          {formatDistanceToNow(new Date(feedback.created_at), { 
                            addSuffix: true, 
                            locale: ko 
                          })}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Feedback Dialog */}
      <Dialog open={!!selectedSession} onOpenChange={() => setSelectedSession(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>피드백 작성</DialogTitle>
            <DialogDescription>
              학생의 모의면접 내용을 확인하고 피드백을 작성해주세요.
            </DialogDescription>
          </DialogHeader>
          
          {selectedSession && (
            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
              {/* Student Info */}
              <div className="flex items-center gap-2 p-3 bg-muted/50 rounded-lg">
                <User className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="font-medium">{selectedSession.profiles?.name || '익명 학생'}</p>
                </div>
              </div>

              {/* Question Info */}
              <div>
                <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                  <FileText className="h-4 w-4" />
                  문제 정보
                </h4>
                <Card>
                  <CardContent className="pt-4">
                    <div className="flex flex-wrap gap-2 mb-2">
                      {selectedSession.questions?.universities && (
                        <Badge variant="outline">
                          {selectedSession.questions.universities.name}
                        </Badge>
                      )}
                      <Badge variant="secondary">
                        {selectedSession.questions?.year}학년도
                      </Badge>
                      <Badge variant="secondary">
                        {streamLabels[selectedSession.questions?.stream] || selectedSession.questions?.stream}
                      </Badge>
                    </div>
                    <h5 className="font-medium mb-2">{selectedSession.questions?.title}</h5>
                    <div className="max-h-40 overflow-y-auto bg-muted/50 rounded p-3">
                      <p className="text-sm whitespace-pre-wrap">
                        {selectedSession.questions?.content}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Recording Video */}
              {selectedSession.media_url && (
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                    <Video className="h-4 w-4" />
                    녹화 영상
                  </h4>
                  <Card>
                    <CardContent className="pt-4">
                      <video
                        src={selectedSession.media_url}
                        controls
                        className="w-full rounded-lg bg-black"
                        style={{ maxHeight: '300px' }}
                      >
                        브라우저가 비디오 재생을 지원하지 않습니다.
                      </video>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Student Memo */}
              {selectedSession.memo && (
                <div>
                  <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                    <BookOpen className="h-4 w-4" />
                    학생 메모
                  </h4>
                  <Card>
                    <CardContent className="pt-4">
                      <div className="bg-muted/50 rounded p-3 max-h-40 overflow-y-auto">
                        <p className="text-sm whitespace-pre-wrap">
                          {selectedSession.memo}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Feedback Input */}
              <div>
                <h4 className="text-sm font-semibold flex items-center gap-2 mb-2">
                  <MessageSquare className="h-4 w-4" />
                  피드백 작성
                </h4>
                <Textarea
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="학생에게 전달할 피드백을 작성해주세요. 면접 답변의 강점과 개선점, 구체적인 조언 등을 포함해주세요."
                  className="min-h-[150px]"
                />
              </div>
            </div>
          )}

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setSelectedSession(null)}>
              취소
            </Button>
            <Button onClick={handleSendFeedback} disabled={submitting || !feedbackText.trim()}>
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  전송 중...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  피드백 전송
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
