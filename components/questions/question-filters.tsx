'use client'

import React from "react"

import { useRouter, useSearchParams } from 'next/navigation'
import { useCallback } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Search, RotateCcw } from 'lucide-react'

interface University {
  id: string
  name: string
}

interface QuestionFiltersProps {
  universities: University[]
  currentFilters: {
    university?: string
    year?: string
    stream?: string
    search?: string
  }
}

const streams = [
  { value: 'humanities', label: '인문계열' },
  { value: 'social', label: '사회계열' },
  { value: 'natural', label: '자연계열' },
  { value: 'engineering', label: '공학계열' },
  { value: 'medical', label: '의학계열' },
  { value: 'arts', label: '예술계열' },
]

const years = Array.from({ length: 10 }, (_, i) => {
  const year = 2026 - i
  return { value: year.toString(), label: `${year}학년도` }
})

export function QuestionFilters({ universities, currentFilters }: QuestionFiltersProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  const updateFilter = useCallback((key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString())
    if (value && value !== 'all') {
      params.set(key, value)
    } else {
      params.delete(key)
    }
    params.delete('page') // Reset page when filters change
    router.push(`/questions?${params.toString()}`)
  }, [router, searchParams])

  const resetFilters = useCallback(() => {
    router.push('/questions')
  }, [router])

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const formData = new FormData(e.currentTarget)
    const search = formData.get('search') as string
    updateFilter('search', search || null)
  }

  const hasActiveFilters = currentFilters.university || currentFilters.year || 
    currentFilters.stream || currentFilters.search

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">필터</CardTitle>
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={resetFilters}
              className="h-8 px-2 text-muted-foreground"
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              초기화
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Search */}
        <form onSubmit={handleSearchSubmit}>
          <Label htmlFor="search" className="text-sm font-medium">
            검색
          </Label>
          <div className="flex gap-2 mt-1.5">
            <Input
              id="search"
              name="search"
              placeholder="키워드 검색..."
              defaultValue={currentFilters.search || ''}
              className="flex-1"
            />
            <Button type="submit" size="icon" variant="secondary">
              <Search className="h-4 w-4" />
            </Button>
          </div>
        </form>

        {/* University */}
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">대학</Label>
          <Select
            value={currentFilters.university || 'all'}
            onValueChange={(value) => updateFilter('university', value)}
          >
            <SelectTrigger>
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
        </div>

        {/* Year */}
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">연도</Label>
          <Select
            value={currentFilters.year || 'all'}
            onValueChange={(value) => updateFilter('year', value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="연도 선택" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체 연도</SelectItem>
              {years.map((year) => (
                <SelectItem key={year.value} value={year.value}>
                  {year.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Stream */}
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">계열</Label>
          <Select
            value={currentFilters.stream || 'all'}
            onValueChange={(value) => updateFilter('stream', value)}
          >
            <SelectTrigger>
              <SelectValue placeholder="계열 선택" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">전체 계열</SelectItem>
              {streams.map((stream) => (
                <SelectItem key={stream.value} value={stream.value}>
                  {stream.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardContent>
    </Card>
  )
}
