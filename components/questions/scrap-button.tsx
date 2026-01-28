'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Bookmark } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

interface ScrapButtonProps {
  questionId: string
}

export function ScrapButton({ questionId }: ScrapButtonProps) {
  const [isScrapped, setIsScrapped] = useState(false)
  const [loading, setLoading] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const checkScrapStatus = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      setUserId(user.id)

      const { data } = await supabase
        .from('scraps')
        .select('id')
        .eq('user_id', user.id)
        .eq('question_id', questionId)
        .single()

      setIsScrapped(!!data)
    }

    checkScrapStatus()
  }, [questionId, supabase])

  const handleToggleScrap = async () => {
    if (!userId) {
      toast.error('로그인이 필요합니다.')
      return
    }

    setLoading(true)

    if (isScrapped) {
      // Remove scrap
      const { error } = await supabase
        .from('scraps')
        .delete()
        .eq('user_id', userId)
        .eq('question_id', questionId)

      if (error) {
        toast.error('스크랩 해제에 실패했습니다.')
      } else {
        setIsScrapped(false)
        toast.success('스크랩이 해제되었습니다.')
      }
    } else {
      // Add scrap
      const { error } = await supabase
        .from('scraps')
        .insert({
          user_id: userId,
          question_id: questionId,
        })

      if (error) {
        toast.error('스크랩에 실패했습니다.')
      } else {
        setIsScrapped(true)
        toast.success('스크랩되었습니다.')
      }
    }

    setLoading(false)
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleToggleScrap}
      disabled={loading}
      className={cn(
        'shrink-0',
        isScrapped && 'text-primary'
      )}
      aria-label={isScrapped ? '스크랩 해제' : '스크랩'}
    >
      <Bookmark className={cn('h-5 w-5', isScrapped && 'fill-current')} />
    </Button>
  )
}
