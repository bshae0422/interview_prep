import { createClient } from '@/lib/supabase/server'
import { QuestionCard } from './question-card'
import { Button } from '@/components/ui/button'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, FileQuestion } from 'lucide-react'

interface QuestionListProps {
  filters: {
    university?: string
    year?: string
    stream?: string
    search?: string
    page?: string
  }
}

const ITEMS_PER_PAGE = 10

export async function QuestionList({ filters }: QuestionListProps) {
  const supabase = await createClient()
  const page = parseInt(filters.page || '1', 10)
  const offset = (page - 1) * ITEMS_PER_PAGE

  let query = supabase
    .from('questions')
    .select(`
      *,
      universities (
        id,
        name
      )
    `, { count: 'exact' })
    .order('year', { ascending: false })
    .order('created_at', { ascending: false })

  if (filters.university) {
    query = query.eq('university_id', filters.university)
  }

  if (filters.year) {
    query = query.eq('year', parseInt(filters.year, 10))
  }

  if (filters.stream) {
    query = query.eq('stream', filters.stream)
  }

  if (filters.search) {
    query = query.or(`title.ilike.%${filters.search}%,content.ilike.%${filters.search}%`)
  }

  const { data: questions, count, error } = await query
    .range(offset, offset + ITEMS_PER_PAGE - 1)

  if (error) {
    console.error('Error fetching questions:', error)
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">문제를 불러오는 중 오류가 발생했습니다.</p>
      </div>
    )
  }

  if (!questions || questions.length === 0) {
    return (
      <div className="text-center py-12">
        <FileQuestion className="h-12 w-12 mx-auto text-muted-foreground/50 mb-4" />
        <h3 className="text-lg font-medium text-foreground mb-1">문제가 없습니다</h3>
        <p className="text-muted-foreground">
          조건에 맞는 문제가 없습니다. 필터를 변경해보세요.
        </p>
      </div>
    )
  }

  const totalPages = Math.ceil((count || 0) / ITEMS_PER_PAGE)

  // Build pagination URL
  const buildPageUrl = (pageNum: number) => {
    const params = new URLSearchParams()
    if (filters.university) params.set('university', filters.university)
    if (filters.year) params.set('year', filters.year)
    if (filters.stream) params.set('stream', filters.stream)
    if (filters.search) params.set('search', filters.search)
    params.set('page', pageNum.toString())
    return `/questions?${params.toString()}`
  }

  return (
    <div>
      {/* Results count */}
      <div className="mb-4 text-sm text-muted-foreground">
        총 <span className="font-medium text-foreground">{count}</span>개의 문제
      </div>

      {/* Question cards */}
      <div className="space-y-4">
        {questions.map((question) => (
          <QuestionCard 
            key={question.id} 
            question={question}
            university={question.universities}
          />
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-8">
          <Link href={buildPageUrl(page - 1)} aria-disabled={page <= 1}>
            <Button 
              variant="outline" 
              size="icon"
              disabled={page <= 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </Link>
          
          <div className="flex items-center gap-1">
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum: number
              if (totalPages <= 5) {
                pageNum = i + 1
              } else if (page <= 3) {
                pageNum = i + 1
              } else if (page >= totalPages - 2) {
                pageNum = totalPages - 4 + i
              } else {
                pageNum = page - 2 + i
              }
              
              return (
                <Link key={pageNum} href={buildPageUrl(pageNum)}>
                  <Button
                    variant={pageNum === page ? 'default' : 'outline'}
                    size="icon"
                    className="w-10"
                  >
                    {pageNum}
                  </Button>
                </Link>
              )
            })}
          </div>

          <Link href={buildPageUrl(page + 1)} aria-disabled={page >= totalPages}>
            <Button 
              variant="outline" 
              size="icon"
              disabled={page >= totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      )}
    </div>
  )
}
