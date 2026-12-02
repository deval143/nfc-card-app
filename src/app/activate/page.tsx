import { Suspense } from 'react'
import { ActivateContent } from './ActivateContent'
import { Loader2, CreditCard } from 'lucide-react'

export default function ActivatePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
      </div>
    }>
      <ActivateContent />
    </Suspense>
  )
}