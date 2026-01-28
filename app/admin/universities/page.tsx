'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
import { GraduationCap, Loader2, Plus, Pencil, Trash2 } from 'lucide-react'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'
import { toast } from 'sonner'

interface University {
  id: string
  name: string
  created_at: string
  questionCount?: number
}

export default function UniversitiesPage() {
  const [universities, setUniversities] = useState<University[]>([])
  const [loading, setLoading] = useState(true)
  
  // Dialog states
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [editingUniversity, setEditingUniversity] = useState<University | null>(null)
  const [universityName, setUniversityName] = useState('')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const fetchUniversities = async () => {
    const supabase = createClient()

    const { data: univData, error } = await supabase
      .from('universities')
      .select('*')
      .order('name')

    if (error) {
      console.error('Error fetching universities:', error)
      toast.error('대학 목록을 불러오는데 실패했습니다.')
      setLoading(false)
      return
    }

    // Get question counts for each university
    const universitiesWithCounts = await Promise.all(
      (univData || []).map(async (uni) => {
        const { count } = await supabase
          .from('questions')
          .select('*', { count: 'exact', head: true })
          .eq('university_id', uni.id)

        return { ...uni, questionCount: count || 0 }
      })
    )

    setUniversities(universitiesWithCounts)
    setLoading(false)
  }

  useEffect(() => {
    fetchUniversities()
  }, [])

  const openCreateDialog = () => {
    setEditingUniversity(null)
    setUniversityName('')
    setIsDialogOpen(true)
  }

  const openEditDialog = (university: University) => {
    setEditingUniversity(university)
    setUniversityName(university.name)
    setIsDialogOpen(true)
  }

  const openDeleteDialog = (university: University) => {
    setEditingUniversity(university)
    setIsDeleteDialogOpen(true)
  }

  const handleSave = async () => {
    if (!universityName.trim()) {
      toast.error('대학명을 입력해주세요.')
      return
    }

    setSaving(true)
    const supabase = createClient()

    if (editingUniversity) {
      // Update
      const { error } = await supabase
        .from('universities')
        .update({ name: universityName.trim() })
        .eq('id', editingUniversity.id)

      if (error) {
        console.error('Error updating university:', error)
        toast.error('대학 수정에 실패했습니다.')
      } else {
        toast.success('대학이 수정되었습니다.')
        fetchUniversities()
      }
    } else {
      // Create
      const { error } = await supabase
        .from('universities')
        .insert({ name: universityName.trim() })

      if (error) {
        if (error.code === '23505') {
          toast.error('이미 존재하는 대학명입니다.')
        } else {
          console.error('Error creating university:', error)
          toast.error('대학 추가에 실패했습니다.')
        }
      } else {
        toast.success('대학이 추가되었습니다.')
        fetchUniversities()
      }
    }

    setSaving(false)
    setIsDialogOpen(false)
  }

  const handleDelete = async () => {
    if (!editingUniversity) return

    setDeleting(true)
    const supabase = createClient()

    const { error } = await supabase
      .from('universities')
      .delete()
      .eq('id', editingUniversity.id)

    if (error) {
      console.error('Error deleting university:', error)
      toast.error('대학 삭제에 실패했습니다.')
    } else {
      toast.success('대학이 삭제되었습니다.')
      fetchUniversities()
    }

    setDeleting(false)
    setIsDeleteDialogOpen(false)
    setEditingUniversity(null)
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
            <GraduationCap className="h-8 w-8" />
            대학 관리
          </h1>
          <p className="text-muted-foreground mt-1">
            대학 목록을 관리합니다.
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          대학 추가
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>대학 목록</CardTitle>
          <CardDescription>
            총 {universities.length}개의 대학
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>대학명</TableHead>
                <TableHead>등록된 문제</TableHead>
                <TableHead>등록일</TableHead>
                <TableHead className="text-right">관리</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {universities.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                    대학이 없습니다.
                  </TableCell>
                </TableRow>
              ) : (
                universities.map((university) => (
                  <TableRow key={university.id}>
                    <TableCell className="font-medium">
                      {university.name}
                    </TableCell>
                    <TableCell>{university.questionCount}개</TableCell>
                    <TableCell>
                      {format(new Date(university.created_at), 'yyyy.MM.dd', { locale: ko })}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(university)}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openDeleteDialog(university)}
                        className="text-destructive hover:text-destructive"
                        disabled={university.questionCount && university.questionCount > 0}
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingUniversity ? '대학 수정' : '대학 추가'}
            </DialogTitle>
            <DialogDescription>
              {editingUniversity ? '대학명을 수정합니다.' : '새로운 대학을 추가합니다.'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-4">
            <label className="text-sm font-medium mb-2 block">대학명</label>
            <Input
              value={universityName}
              onChange={(e) => setUniversityName(e.target.value)}
              placeholder="예: 서울대학교"
            />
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
                editingUniversity ? '수정' : '추가'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>대학 삭제</AlertDialogTitle>
            <AlertDialogDescription>
              "{editingUniversity?.name}" 대학을 삭제하시겠습니까?
              {editingUniversity?.questionCount && editingUniversity.questionCount > 0 && (
                <span className="block mt-2 text-destructive">
                  이 대학에 {editingUniversity.questionCount}개의 문제가 등록되어 있어 삭제할 수 없습니다.
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deleting || (editingUniversity?.questionCount && editingUniversity.questionCount > 0)}
            >
              {deleting ? '삭제 중...' : '삭제'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
