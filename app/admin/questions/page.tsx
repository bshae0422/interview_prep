'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { FileText, Search, Loader2, Plus, Pencil, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

interface Question {
  id: string
  title: string
  content: string
  year: number
  stream: string
  admission_type: string
  university_id: string
  universities?: { name: string } | null
  created_at: string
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

const emptyQuestion = {
  title: '',
  content: '',
  year: new Date().getFullYear(),
  stream: 'HUMANITIES',
  admission_type: '수시',
  university_id: '',
}

export default function QuestionsPage() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [universities, setUniversities] = useState<University[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [universityFilter, setUniversityFilter] = useState<string>('all')
  
  // Dialog states
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null)
  const [formData, setFormData] = useState(emptyQuestion)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const fetchData = async () => {
    const supabase = createClient()

    // Fetch universities
    const { data: univData } = await supabase
      .from('universities')
      .select('id, name')
      .order('name')

    setUniversities(univData || [])

    // Fetch questions
    const { data: questionsData, error } = await supabase
      .from('questions')
      .select(`
        *,
        universities (name)
      `)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching questions:', error)
      toast.error('문제 목록을 불러오는데 실패했습니다.')
    } else {
      setQuestions(questionsData || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    fetchData()
  }, [])

  const filteredQuestions = questions.filter(q => {
    const matchesSearch = 
      q.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.content.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesUniversity = 
      universityFilter === 'all' || q.university_id === universityFilter
    return matchesSearch && matchesUniversity
  })

  const openCreateDialog = () => {
    setEditingQuestion(null)
    setFormData(emptyQuestion)
    setIsDialogOpen(true)
  }

  const openEditDialog = (question: Question) => {
    setEditingQuestion(question)
    setFormData({
      title: question.title,
      content: question.content,
      year: question.year,
      stream: question.stream,
      admission_type: question.admission_type,
      university_id: question.university_id,
    })
    setIsDialogOpen(true)
  }

  const openDeleteDialog = (question: Question) => {
    setEditingQuestion(question)
    setIsDeleteDialogOpen(true)
  }

  const handleSave = async () => {
    if (!formData.title || !formData.content || !formData.university_id) {
      toast.error('모든 필수 항목을 입력해주세요.')
      return
    }

    setSaving(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (editingQuestion) {
      // Update
      const { error } = await supabase
        .from('questions')
        .update({
          ...formData,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingQuestion.id)

      if (error) {
        console.error('Error updating question:', error)
        toast.error('문제 수정에 실패했습니다.')
      } else {
        toast.success('문제가 수정되었습니다.')
        fetchData()
      }
    } else {
      // Create
      const { error } = await supabase
        .from('questions')
        .insert({
          ...formData,
          created_by: user?.id,
        })

      if (error) {
        console.error('Error creating question:', error)
        toast.error('문제 추가에 실패했습니다.')
      } else {
        toast.success('문제가 추가되었습니다.')
        fetchData()
      }
    }

    setSaving(false)
    setIsDialogOpen(false)
  }

  const handleDelete = async () => {
    if (!editingQuestion) return

    setDeleting(true)
    const supabase = createClient()

    const { error } = await supabase
      .from('questions')
      .delete()
      .eq('id', editingQuestion.id)

    if (error) {
      console.error('Error deleting question:', error)
      toast.error('문제 삭제에 실패했습니다.')
    } else {
      toast.success('문제가 삭제되었습니다.')
      fetchData()
    }

    setDeleting(false)
    setIsDeleteDialogOpen(false)
    setEditingQuestion(null)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    )
  }

  return (
    <div className="p-8">
      <div className="mb-8 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <FileText className="h-8 w-8" />
            문제 관리
          </h1>
          <p className="text-muted-foreground mt-1">
            기출문제를 추가, 수정, 삭제할 수 있습니다.
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          문제 추가
        </Button>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row gap-4 justify-between">
            <div>
              <CardTitle>문제 목록</CardTitle>
              <CardDescription>
                총 {filteredQuestions.length}개의 문제
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="제목 또는 내용 검색"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9 w-64"
                />
              </div>
              <Select value={universityFilter} onValueChange={setUniversityFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="대학 필터" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">전체 대학</SelectItem>
                  {universities.map(uni => (
                    <SelectItem key={uni.id} value={uni.id}>
                      {uni.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>제목</TableHead>
                <TableHead>대학</TableHead>
                <TableHead>년도</TableHead>
                <TableHead>계열</TableHead>
                <TableHead>전형</TableHead>
                <TableHead className="text-right">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredQuestions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                    문제가 없습니다.
                  </TableCell>
                </TableRow>
              ) : (
                filteredQuestions.map((question) => (
                  <TableRow key={question.id}>
                    <TableCell className="font-medium max-w-xs truncate">
                      {question.title}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {question.universities?.name || '-'}
                      </Badge>
                    </TableCell>
                    <TableCell>{question.year}학년도</TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {streamLabels[question.stream] || question.stream}
                      </Badge>
                    </TableCell>
                    <TableCell>{question.admission_type}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(question)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDeleteDialog(question)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingQuestion ? '문제 수정' : '문제 추가'}
            </DialogTitle>
            <DialogDescription>
              {editingQuestion ? '문제 정보를 수정합니다.' : '새로운 기출문제를 추가합니다.'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium mb-2 block">제목 *</label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="문제 제목"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">대학 *</label>
                <Select 
                  value={formData.university_id} 
                  onValueChange={(v) => setFormData({ ...formData, university_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="대학 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    {universities.map(uni => (
                      <SelectItem key={uni.id} value={uni.id}>
                        {uni.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">년도 *</label>
                <Input
                  type="number"
                  value={formData.year}
                  onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value) })}
                  placeholder="2024"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium mb-2 block">계열 *</label>
                <Select 
                  value={formData.stream} 
                  onValueChange={(v) => setFormData({ ...formData, stream: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="계열 선택" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="HUMANITIES">인문계열</SelectItem>
                    <SelectItem value="SOCIAL">사회계열</SelectItem>
                    <SelectItem value="NATURAL">자연계열</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">전형 *</label>
                <Input
                  value={formData.admission_type}
                  onChange={(e) => setFormData({ ...formData, admission_type: e.target.value })}
                  placeholder="수시, 정시 등"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-2 block">문제 내용 *</label>
              <Textarea
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="제시문 및 문제 내용을 입력하세요."
                className="min-h-[200px]"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              취소
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  저장 중...
                </>
              ) : (
                editingQuestion ? '수정' : '추가'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>문제 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              "{editingQuestion?.title}" 문제를 삭제하시겠습니까?
              <br />
              이 작업은 되돌릴 수 없으며, 관련된 세션과 피드백도 함께 삭제됩니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleting}
            >
              {deleting ? '삭제 중...' : '삭제'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
