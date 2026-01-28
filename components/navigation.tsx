'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/components/auth-provider'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { GraduationCap, BookOpen, Video, Menu, X, LogIn, LogOut, User, LayoutDashboard, Settings } from 'lucide-react'

const navItems = [
  { href: '/questions', label: '문제 은행', icon: BookOpen },
  { href: '/simulation', label: '모의 면접', icon: Video },
]

const roleLabels: Record<string, string> = {
  STUDENT: '학생',
  MENTOR: '멘토',
  ADMIN: '관리자',
}

interface Profile {
  name: string | null
  role: string | null
}

export function Navigation() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const pathname = usePathname()
  const { user, loading } = useAuth()

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user) {
        setProfile(null)
        return
      }

      const supabase = createClient()
      const { data: profileData } = await supabase
        .from('profiles')
        .select('name, role')
        .eq('id', user.id)
        .single()
      
      setProfile(profileData)
    }

    fetchProfile()
  }, [user])

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    // 페이지 새로고침으로 모든 상태 초기화
    window.location.href = '/'
  }

  const getUserInitials = () => {
    if (profile?.name) {
      return profile.name.slice(0, 2)
    }
    if (user?.email) {
      return user.email.slice(0, 2).toUpperCase()
    }
    return 'U'
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <GraduationCap className="h-7 w-7 text-primary" />
          <span className="text-xl font-bold text-foreground">면접멘토</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const isActive = pathname.startsWith(item.href)
            return (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={isActive ? 'secondary' : 'ghost'}
                  className="gap-2"
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Button>
              </Link>
            )
          })}
          {user && (
            <Link href="/mypage">
              <Button
                variant={pathname.startsWith('/mypage') ? 'secondary' : 'ghost'}
                className="gap-2"
              >
                <LayoutDashboard className="h-4 w-4" />
                마이페이지
              </Button>
            </Link>
          )}
          {profile?.role === 'ADMIN' && (
            <Link href="/admin">
              <Button
                variant={pathname.startsWith('/admin') ? 'secondary' : 'ghost'}
                className="gap-2"
              >
                <Settings className="h-4 w-4" />
                관리자
              </Button>
            </Link>
          )}
        </nav>

        {/* Auth Section */}
        <div className="hidden md:flex items-center gap-2">
          {loading ? (
            <div className="w-8 h-8 rounded-full bg-muted animate-pulse" />
          ) : user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-9 w-9 rounded-full">
                  <Avatar className="h-9 w-9">
                    <AvatarFallback className="bg-primary text-primary-foreground">
                      {getUserInitials()}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">
                      {profile?.name || '사용자'}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                      {user.email}
                    </p>
                    {profile?.role && (
                      <p className="text-xs leading-none text-primary">
                        {roleLabels[profile.role] || profile.role}
                      </p>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} className="text-destructive cursor-pointer">
                  <LogOut className="mr-2 h-4 w-4" />
                  로그아웃
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  로그인
                </Button>
              </Link>
              <Link href="/signup">
                <Button size="sm">
                  회원가입
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t bg-card">
          <nav className="container mx-auto px-4 py-4 flex flex-col gap-2">
            {navItems.map((item) => {
              const Icon = item.icon
              const isActive = pathname.startsWith(item.href)
              return (
                <Link key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)}>
                  <Button
                    variant={isActive ? 'secondary' : 'ghost'}
                    className="w-full justify-start gap-2"
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Button>
                </Link>
              )
            })}
            {user && (
              <Link href="/mypage" onClick={() => setMobileMenuOpen(false)}>
                <Button
                  variant={pathname.startsWith('/mypage') ? 'secondary' : 'ghost'}
                  className="w-full justify-start gap-2"
                >
                  <LayoutDashboard className="h-4 w-4" />
                  마이페이지
                </Button>
              </Link>
            )}
            {profile?.role === 'ADMIN' && (
              <Link href="/admin" onClick={() => setMobileMenuOpen(false)}>
                <Button
                  variant={pathname.startsWith('/admin') ? 'secondary' : 'ghost'}
                  className="w-full justify-start gap-2"
                >
                  <Settings className="h-4 w-4" />
                  관리자
                </Button>
              </Link>
            )}
            
            <div className="border-t my-2 pt-2">
              {user ? (
                <>
                  <div className="px-3 py-2 mb-2">
                    <p className="text-sm font-medium">{profile?.name || '사용자'}</p>
                    <p className="text-xs text-muted-foreground">{user.email}</p>
                    {profile?.role && (
                      <p className="text-xs text-primary mt-1">
                        {roleLabels[profile.role] || profile.role}
                      </p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    className="w-full justify-start gap-2 text-destructive"
                    onClick={() => {
                      handleLogout()
                      setMobileMenuOpen(false)
                    }}
                  >
                    <LogOut className="h-4 w-4" />
                    로그아웃
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="ghost" className="w-full justify-start gap-2">
                      <LogIn className="h-4 w-4" />
                      로그인
                    </Button>
                  </Link>
                  <Link href="/signup" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full justify-start gap-2 mt-2">
                      <User className="h-4 w-4" />
                      회원가입
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  )
}
