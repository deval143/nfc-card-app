'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { ActivateForm } from '@/components/activate/ActivateForm'
import { Loader2, CreditCard } from 'lucide-react'

export default function ActivatePage() {
  const searchParams = useSearchParams()
  const codeFromUrl = searchParams.get('code')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />
      <main className="flex-1 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 bg-primary-100 rounded-full flex items-center justify-center">
              <CreditCard className="w-8 h-8 text-primary-600" />
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Activate Your Card</h1>
            <p className="mt-2 text-gray-600">
              Set up your NFC card or QR standee with your desired link
            </p>
          </div>
          <ActivateForm initialCardId={codeFromUrl} />
        </div>
      </main>
      <Footer />
    </div>
  )
}