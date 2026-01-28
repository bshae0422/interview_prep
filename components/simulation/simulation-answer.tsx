'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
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
import { Clock, Video, VideoOff, Mic, MicOff, Square, AlertTriangle, Loader2 } from 'lucide-react'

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

interface SimulationAnswerProps {
  question: Question
  memo: string
  timeLimit: number
  onComplete: (mediaUrl: string | null) => void
}

export function SimulationAnswer({ question, memo, timeLimit, onComplete }: SimulationAnswerProps) {
  const [timeLeft, setTimeLeft] = useState(timeLimit)
  const [isRecording, setIsRecording] = useState(false)
  const [hasStarted, setHasStarted] = useState(false)
  const [showWarning, setShowWarning] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const [isMuted, setIsMuted] = useState(false)
  const [isVideoOff, setIsVideoOff] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  
  const videoRef = useRef<HTMLVideoElement>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])

  // 녹화 영상 업로드 함수
  const uploadRecording = async (blob: Blob): Promise<string | null> => {
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        console.log('User not logged in, skipping upload')
        return null
      }

      const fileName = `${user.id}/${Date.now()}.webm`
      
      const { data, error } = await supabase.storage
        .from('recordings')
        .upload(fileName, blob, {
          contentType: 'video/webm',
          cacheControl: '3600'
        })

      if (error) {
        console.error('Upload error:', error)
        return null
      }

      // Public URL 생성
      const { data: { publicUrl } } = supabase.storage
        .from('recordings')
        .getPublicUrl(fileName)

      console.log('Video uploaded:', publicUrl)
      return publicUrl
    } catch (error) {
      console.error('Upload failed:', error)
      return null
    }
  }

  const formatTime = useCallback((seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }, [])

  // Initialize camera
  useEffect(() => {
    async function initCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720, facingMode: 'user' },
          audio: true
        })
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
        }
      } catch (error) {
        console.error('Camera access error:', error)
        setCameraError('카메라 접근 권한이 필요합니다. 브라우저 설정을 확인해주세요.')
      }
    }

    initCamera()

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop())
      }
    }
  }, [])

  // Timer
  useEffect(() => {
    if (!hasStarted) return

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          handleStopRecording()
          return 0
        }
        if (prev === 60) {
          setShowWarning(true)
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [hasStarted])

  const handleStartRecording = async () => {
    if (!streamRef.current) return

    chunksRef.current = []
    const mediaRecorder = new MediaRecorder(streamRef.current, {
      mimeType: 'video/webm;codecs=vp9'
    })
    
    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data)
      }
    }

    mediaRecorder.onstop = async () => {
      // 녹화된 영상을 Blob으로 합치기
      const blob = new Blob(chunksRef.current, { type: 'video/webm' })
      
      if (blob.size > 0) {
        setIsUploading(true)
        const mediaUrl = await uploadRecording(blob)
        setIsUploading(false)
        onComplete(mediaUrl)
      } else {
        onComplete(null)
      }
    }

    mediaRecorderRef.current = mediaRecorder
    mediaRecorder.start(1000) // 1초마다 데이터 수집
    setIsRecording(true)
    setHasStarted(true)
  }

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
    } else {
      onComplete(null)
    }
  }

  const handleComplete = () => {
    setShowConfirm(true)
  }

  const confirmComplete = () => {
    handleStopRecording()
  }

  const toggleMute = () => {
    if (streamRef.current) {
      streamRef.current.getAudioTracks().forEach(track => {
        track.enabled = isMuted
      })
      setIsMuted(!isMuted)
    }
  }

  const toggleVideo = () => {
    if (streamRef.current) {
      streamRef.current.getVideoTracks().forEach(track => {
        track.enabled = isVideoOff
      })
      setIsVideoOff(!isVideoOff)
    }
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
              <Badge variant="default" className="bg-destructive">
                답변 단계 {isRecording && '(녹화 중)'}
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
              {hasStarted ? (
                <Button variant="destructive" onClick={handleComplete}>
                  <Square className="h-4 w-4 mr-2" />
                  종료
                </Button>
              ) : (
                <Button onClick={handleStartRecording} disabled={!!cameraError}>
                  <Video className="h-4 w-4 mr-2" />
                  녹화 시작
                </Button>
              )}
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

      {/* Main Content */}
      <main className="pt-20 h-screen">
        <div className="h-[calc(100vh-80px)] grid grid-cols-1 lg:grid-cols-3 gap-0">
          {/* Left: Camera View */}
          <div className="lg:col-span-2 h-full overflow-hidden flex flex-col bg-black">
            <div className="flex-1 relative">
              {cameraError ? (
                <div className="absolute inset-0 flex items-center justify-center text-white p-4">
                  <div className="text-center">
                    <VideoOff className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>{cameraError}</p>
                  </div>
                </div>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                  style={{ transform: 'scaleX(-1)' }} // Mirror effect
                />
              )}
              
              {/* Recording indicator */}
              {isRecording && (
                <div className="absolute top-4 left-4 flex items-center gap-2 px-3 py-1.5 bg-destructive text-destructive-foreground rounded-full text-sm">
                  <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                  녹화 중
                </div>
              )}
              
              {/* Uploading indicator */}
              {isUploading && (
                <div className="absolute inset-0 bg-black/70 flex items-center justify-center">
                  <div className="text-center text-white">
                    <Loader2 className="h-12 w-12 mx-auto mb-4 animate-spin" />
                    <p className="text-lg font-medium">녹화 영상 업로드 중...</p>
                    <p className="text-sm opacity-70">잠시만 기다려주세요</p>
                  </div>
                </div>
              )}

              {/* Camera controls */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2">
                <Button
                  variant={isMuted ? 'destructive' : 'secondary'}
                  size="icon"
                  onClick={toggleMute}
                  className="rounded-full"
                >
                  {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
                </Button>
                <Button
                  variant={isVideoOff ? 'destructive' : 'secondary'}
                  size="icon"
                  onClick={toggleVideo}
                  className="rounded-full"
                >
                  {isVideoOff ? <VideoOff className="h-5 w-5" /> : <Video className="h-5 w-5" />}
                </Button>
              </div>
            </div>
          </div>

          {/* Right: Memo */}
          <div className="h-full overflow-hidden flex flex-col border-l">
            <div className="px-4 py-3 border-b bg-muted/30 flex-shrink-0">
              <h2 className="font-semibold text-foreground">메모 (읽기 전용)</h2>
              <p className="text-sm text-muted-foreground">
                분석 단계에서 작성한 메모입니다
              </p>
            </div>
            <div className="flex-1 overflow-y-auto p-4">
              {memo ? (
                <p className="whitespace-pre-wrap text-foreground">
                  {memo}
                </p>
              ) : (
                <p className="text-muted-foreground italic">
                  작성된 메모가 없습니다.
                </p>
              )}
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
              답변 시간이 1분 남았습니다. 마무리 발언을 준비하세요.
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
            <AlertDialogTitle>면접을 종료하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              녹화가 종료되고 결과 페이지로 이동합니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction onClick={confirmComplete}>
              종료
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
