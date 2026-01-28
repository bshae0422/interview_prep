import { Suspense } from 'react'
import { createClient } from '@/lib/supabase/server'
import { Navigation } from '@/components/navigation'
import { QuestionFilters } from '@/components/questions/question-filters'
import { QuestionList } from '@/components/questions/question-list'
import { Skeleton } from '@/components/ui/skeleton'

export const metadata = {
  title: '문제 은행 - 면접멘토',
  description: '대학별, 연도별, 계열별로 분류된 제시문 기반 면접 문제를 탐색하세요.',
}

interface PageProps {
  searchParams: Promise<{
    university?: string
    year?: string
    stream?: string
    search?: string
    page?: string
  }>
}

export default async function QuestionsPage({ searchParams }: PageProps) {
  const params = await searchParams
  const supabase = await createClient()
  
  // Fetch universities for filter
  const { data: universities } = await supabase
    .from('universities')
    .select('id, name')
    .order('name')

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navigation />
      
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">문제 은행</h1>
          <p className="text-muted-foreground">
            대학별, 연도별, 계열별로 분류된 제시문 기반 면접 문제를 탐색하세요.
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">
          {/* Filters Sidebar */}
          <aside className="w-full lg:w-64 shrink-0">
            <QuestionFilters 
              universities={universities || []}
              currentFilters={params}
            />
          </aside>

          {/* Question List */}
          <div className="flex-1">
            <Suspense fallback={<QuestionListSkeleton />}>
              <QuestionList filters={params} />
            </Suspense>
          </div>
        </div>
      </main>
    </div>
  )
}

function QuestionListSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="border rounded-lg p-6">
          <div className="flex items-start justify-between mb-4">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-8 w-20" />
          </div>
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-3/4" />
          <div className="flex gap-2 mt-4">
            <Skeleton className="h-6 w-16" />
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-6 w-14" />
          </div>
        </div>
      ))}
    </div>
  )
}
