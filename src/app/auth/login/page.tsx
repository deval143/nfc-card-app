import { Suspense } from 'react'
import { LoginContent } from './LoginContent'
import { Loader2, CreditCard } from 'lucide-react'

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    }>
      <LoginContent />
    </Suspense>
  )
}