'use client'

import { useEffect, useState } from 'react'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { AdminDashboard } from '@/components/admin/AdminDashboard'
import { Loader2, Shield } from 'lucide-react'
import { useAuth } from '@/components/providers/AuthProvider'
import { useRouter } from 'next/navigation'

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL || 'your-email@gmail.com'

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth()
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  const [authorized, setAuthorized] = useState(false)

  useEffect(() => {
    setMounted(true)
    if (!authLoading) {
      if (!user) {
        router.push('/activate')
      } else if (user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
        router.push('/')
      } else {
        setAuthorized(true)
      }
    }
  }, [user, authLoading, router])

  if (!mounted || authLoading || !authorized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-primary-100 rounded-full flex items-center justify-center">
            <Shield className="w-8 h-8 text-primary-600" />
          </div>
          <Loader2 className="w-8 h-8 text-primary-600 animate-spin mx-auto" />
          <p className="mt-4 text-gray-600">Verifying admin access...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-1 py-8 px-4 sm:px-6 lg:px-8">
        <AdminDashboard />
      </main>
      <Footer />
    </div>
  )
}