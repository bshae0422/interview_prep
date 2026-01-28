'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Navigation } from '@/components/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Play, Search, GraduationCap, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'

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

interface University {
  id: string
  name: string
}

const streamLabels: Record<string, string> = {
  HUMANITIES: '인문계열',
  SOCIAL: '사회계열',
  NATURAL: '자연계열',
}

export default function SimulationListPage() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [universities, setUniversities] = useState<University[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [selectedUniversity, setSelectedUniversity] = useState<string>('all')
  const [selectedStream, setSelectedStream] = useState<string>('all')
  const [userRole, setUserRole] = useState<string | null>(null)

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
        
        setUserRole(profile?.role || null)
      }
      
      // Fetch universities
      const { data: uniData } = await supabase
        .from('universities')
        .select('id, name')
        .order('name')
      
      if (uniData) {
        setUniversities(uniData)
      }

      // Fetch questions
      let query = supabase
        .from('questions')
        .select(`
          *,
          universities (
            id,
            name
          )
        `)
        .order('created_at', { ascending: false })

      const { data, error } = await query

      if (error) {
        console.error('Error fetching questions:', error)
      } else {
        setQuestions(data || [])
      }
      
      setLoading(false)
    }

    fetchData()
  }, [])

  const isMentor = userRole === 'MENTOR' || userRole === 'ADMIN'

  const handleMentorClick = () => {
    toast.error('멘토 계정은 모의면접 기능을 이용할 수 없습니다.')
  }

  const filteredQuestions = questions.filter(q => {
    const matchesSearch = search === '' || 
      q.title.toLowerCase().includes(search.toLowerCase()) ||
      q.content.toLowerCase().includes(search.toLowerCase())
    const matchesUniversity = selectedUniversity === 'all' || q.universities?.id === selectedUniversity
    const matchesStream = selectedStream === 'all' || q.stream === selectedStream
    return matchesSearch && matchesUniversity && matchesStream
  })

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <main className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">모의 면접</h1>
          <p className="text-muted-foreground">
            연습하고 싶은 문제를 선택하여 실제 면접처럼 연습해보세요.
          </p>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="pt-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="문제 검색..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={selectedUniversity} onValueChange={setSelectedUniversity}>
                <SelectTrigger className="w-full md:w-48">
                  <SelectValue placeholder="대학 선택" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">전체 대학</SelectItem>
                  {universities.map((uni) => (
                    <SelectItem key={uni.id} value={uni.id}>
                      {uni.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={selectedStream} onValueChange={setSelectedStream}>
                <SelectTrigger className="w-full md:w-40">
                  <SelectValue placeholder="계열 선택" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">전체 계열</SelectItem>
                  <SelectItem value="HUMANITIES">인문계열</SelectItem>
                  <SelectItem value="SOCIAL">사회계열</SelectItem>
                  <SelectItem value="NATURAL">자연계열</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Questions List */}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-pulse text-muted-foreground">로딩 중...</div>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <GraduationCap className="h-12 w-12 text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-center">
                {search || selectedUniversity !== 'all' || selectedStream !== 'all'
                  ? '검색 조건에 맞는 문제가 없습니다.'
                  : '등록된 문제가 없습니다.'}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredQuestions.map((question) => (
              <Card key={question.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <CardTitle className="text-lg mb-2">{question.title}</CardTitle>
                      <div className="flex flex-wrap gap-2">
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
                    </div>
                    {isMentor ? (
                      <Button 
                        className="gap-2 shrink-0" 
                        variant="outline"
                        onClick={handleMentorClick}
                      >
                        <AlertCircle className="h-4 w-4" />
                        멘토 제한
                      </Button>
                    ) : (
                      <Link href={`/simulation/${question.id}`}>
                        <Button className="gap-2 shrink-0">
                          <Play className="h-4 w-4" />
                          연습 시작
                        </Button>
                      </Link>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="line-clamp-2">
                    {question.content.substring(0, 200)}...
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
