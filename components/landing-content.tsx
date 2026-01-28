'use client'

import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Navigation } from '@/components/navigation'
import { 
  GraduationCap, 
  BookOpen, 
  Video, 
  MessageSquare, 
  Target
} from 'lucide-react'

const features = [
  {
    icon: BookOpen,
    title: '문제 은행',
    description: '대학별, 연도별, 계열별로 분류된 방대한 제시문 기반 면접 문제를 탐색하세요.',
  },
  {
    icon: Video,
    title: '모의 면접',
    description: '실제 면접과 동일한 환경에서 타이머와 함께 제시문을 읽고 답변을 연습하세요.',
  },
  {
    icon: MessageSquare,
    title: '멘토 피드백',
    description: '녹화된 면접 영상에 대해 전문 멘토로부터 상세한 피드백을 받아보세요.',
  },
  {
    icon: Target,
    title: '취약점 분석',
    description: '연습 결과를 바탕으로 취약한 영역을 파악하고 집중 학습하세요.',
  },
]

export function LandingContent() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-primary/5 to-background py-20 md:py-32">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 text-sm text-primary mb-6">
              <GraduationCap className="h-4 w-4" />
              대입 면접 완벽 대비
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight text-foreground mb-6 text-balance">
              제시문 기반 면접,
              <br />
              <span className="text-primary">체계적으로 준비하세요</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8 text-pretty">
              실제 대학별 기출문제로 연습하고, 전문 멘토의 피드백으로 
              면접 실력을 한 단계 업그레이드하세요.
            </p>
            <div className="flex justify-center">
              <Link href="/questions">
                <Button size="lg" className="gap-2">
                  문제 둘러보기
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold text-foreground mb-4">
              면접 준비의 모든 것
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              문제 탐색부터 피드백까지, 면접 준비에 필요한 모든 기능을 한 곳에서
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature) => {
              const Icon = feature.icon
              return (
                <Card key={feature.title} className="border-0 shadow-sm hover:shadow-md transition-shadow">
                  <CardHeader>
                    <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                      <Icon className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-base">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      

      {/* Footer */}
      <footer className="border-t bg-card py-12">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-6 w-6 text-primary" />
              <span className="text-lg font-bold text-foreground">면접멘토</span>
            </div>
            <div className="text-sm text-muted-foreground">
              &copy; 2026 면접멘토. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
