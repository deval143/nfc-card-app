'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/components/providers/AuthProvider'
import { createClient } from '@/lib/supabase/client'
import { Loader2, CheckCircle, AlertCircle, Eye, EyeOff, Copy, Check, ExternalLink, ArrowRight, User, Gift, CreditCard } from 'lucide-react'
import { maskEmail } from '@/lib/utils'
import Link from 'next/link'
import { useRouter } from 'next/navigation'

const LINK_TYPES = [
  { value: 'Google Review', label: 'Google Review', placeholder: 'https://g.page/yourbusiness/review' },
  { value: 'WhatsApp', label: 'WhatsApp', placeholder: 'https://wa.me/91XXXXXXXXXX' },
  { value: 'UPI', label: 'UPI Payment', placeholder: 'upi://pay?pa=yourupi@bank&pn=Business&am=100' },
  { value: 'Instagram', label: 'Instagram', placeholder: 'https://instagram.com/yourhandle' },
  { value: 'Custom', label: 'Custom URL', placeholder: 'https://yourwebsite.com' },
] as const

type LinkType = typeof LINK_TYPES[number]['value']

interface AssignedCard {
  card_id: string
  link_type: LinkType | null
  target_url: string | null
  is_activated: boolean
}

export function ActivateForm({ initialCardId }: { initialCardId: string | null }) {
  const { user, loading: authLoading, refreshUser } = useAuth()
  const supabase = createClient()
  const router = useRouter()

  const [step, setStep] = useState<'auth' | 'activate' | 'success'>('auth')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [assignedCards, setAssignedCards] = useState<AssignedCard[]>([])
  const [selectedCardId, setSelectedCardId] = useState<string>(initialCardId || '')
  const [linkType, setLinkType] = useState<LinkType>('Custom')
  const [targetUrl, setTargetUrl] = useState('')
  const [showUrl, setShowUrl] = useState(false)
  const [lookupCardId, setLookupCardId] = useState('')
  const [lookupResult, setLookupResult] = useState<{ email: string } | null>(null)

  // Fetch assigned cards for logged-in user
  useEffect(() => {
    if (user) {
      fetchAssignedCards()
    }
  }, [user])

  const fetchAssignedCards = async () => {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from('cards')
        .select('card_id, link_type, target_url, is_activated')
        .or(`owner_email.eq.${user.email?.toLowerCase()},user_id.eq.${user.id}`)
        .eq('is_activated', false)
        .order('created_at', { ascending: false })

      if (error) throw error
      setAssignedCards(data || [])

      // Auto-select first unactivated card if no initial card ID
      if (data && data.length > 0 && !initialCardId && !selectedCardId) {
        setSelectedCardId(data[0].card_id)
        setLinkType(data[0].link_type as LinkType || 'Custom')
        setTargetUrl(data[0].target_url || '')
      }
    } catch (err) {
      console.error('Failed to fetch assigned cards:', err)
    }
  }

  const handleSignIn = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/activate${initialCardId ? `?code=${initialCardId}` : ''}`,
      },
    })
    if (error) setError(error.message)
  }

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccessMessage(null)

    if (!selectedCardId) {
      setError('Please select or enter a Card ID')
      return
    }

    if (!targetUrl.trim()) {
      setError('Please enter a destination URL')
      return
    }

    // Validate URL format
    try {
      new URL(targetUrl)
    } catch {
      setError('Please enter a valid URL (including https://)')
      return
    }

    setLoading(true)

    try {
      const { error } = await supabase
        .from('cards')
        .update({
          is_activated: true,
          link_type: linkType,
          target_url: targetUrl.trim(),
          user_id: user?.id || null,
          status: 'activated',
          updated_at: new Date().toISOString(),
        })
        .eq('card_id', selectedCardId.toUpperCase())

      if (error) throw error

      setSuccessMessage(`Card ${selectedCardId} activated successfully!`)
      setStep('success')

      // Refresh assigned cards
      await fetchAssignedCards()
      if (user) await refreshUser()
    } catch (err) {
      console.error('Activation error:', err)
      setError('Failed to activate card. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLookupResult(null)

    if (!lookupCardId.trim()) {
      setError('Please enter a Card ID to look up')
      return
    }

    try {
      const { data, error } = await supabase
        .from('cards')
        .select('owner_email')
        .eq('card_id', lookupCardId.trim().toUpperCase())
        .single()

      if (error) {
        if (error.code === 'PGRST116') {
          setError('Invalid Card ID')
        } else {
          throw error
        }
      } else if (data?.owner_email) {
        setLookupResult({ email: maskEmail(data.owner_email) })
      } else {
        setLookupResult({ email: 'Not assigned yet' })
      }
    } catch (err) {
      console.error('Lookup error:', err)
      setError('Failed to look up card')
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  // Determine initial step
  useEffect(() => {
    if (!authLoading) {
      if (user) {
        setStep('activate')
      } else {
        setStep('auth')
      }
    }
  }, [user, authLoading])

  if (authLoading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
        <Loader2 className="w-8 h-8 text-primary-600 animate-spin mx-auto" />
        <p className="mt-4 text-gray-600">Checking authentication...</p>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Step 1: Authentication */}
      {step === 'auth' && (
        <div className="p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-6 bg-primary-100 rounded-full flex items-center justify-center">
            <User className="w-8 h-8 text-primary-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Sign in to Activate</h2>
          <p className="mt-2 text-gray-600">
            Sign in with Google to manage your cards and activate them securely.
          </p>

          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
              {error}
            </div>
          )}

          <button
            onClick={handleSignIn}
            disabled={loading}
            className="mt-6 btn-primary w-full max-w-md py-4 text-lg flex items-center justify-center gap-2 mx-auto"
          >
            {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path
                fill="currentColor"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="currentColor"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="currentColor"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="currentColor"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continue with Google
          </button>

          <p className="mt-6 text-sm text-gray-500">
            By continuing, you agree to our{' '}
            <a href="#" className="text-primary-600 hover:underline">Terms of Service</a>{' '}
            and{' '}
            <a href="#" className="text-primary-600 hover:underline">Privacy Policy</a>
          </p>
        </div>
      )}

      {/* Step 2: Activation Form */}
      {step === 'activate' && (
        <div className="p-8 space-y-6">
          {/* Assigned Cards Section */}
          {assignedCards.length > 0 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary-600" />
                Your Assigned Cards (Ready to Activate)
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {assignedCards.map((card) => (
                  <button
                    key={card.card_id}
                    type="button"
                    onClick={() => {
                      setSelectedCardId(card.card_id)
                      setLinkType(card.link_type as LinkType || 'Custom')
                      setTargetUrl(card.target_url || '')
                    }}
                    className={`p-4 rounded-xl border-2 text-left transition-all ${
                      selectedCardId === card.card_id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-gray-200 hover:border-primary-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-lg font-semibold text-gray-900">{card.card_id}</span>
                      {selectedCardId === card.card_id && (
                        <CheckCircle className="w-5 h-5 text-primary-600" />
                      )}
                    </div>
                    <p className="mt-1 text-sm text-gray-500">Click to select for activation</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Manual Card ID Entry */}
          <div className="border-t border-gray-100 pt-6">
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Gift className="w-5 h-5 text-gray-500" />
              Have a gift card or different Card ID? Enter it manually
            </h3>
            <div className="mt-4">
              <label htmlFor="manualCardId" className="label">Card ID</label>
              <input
                type="text"
                id="manualCardId"
                value={selectedCardId}
                onChange={(e) => setSelectedCardId(e.target.value.toUpperCase())}
                className="input-field text-uppercase font-mono"
                placeholder="e.g., TD84K2"
                maxLength={8}
              />
            </div>
          </div>

          {/* Activation Form */}
          {selectedCardId && (
            <div className="border-t border-gray-100 pt-6 space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Configure Your Card</h3>

              <div>
                <label className="label">Link Type</label>
                <select
                  value={linkType}
                  onChange={(e) => setLinkType(e.target.value as LinkType)}
                  className="input-field"
                >
                  {LINK_TYPES.map((type) => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Destination URL</label>
                <div className="relative">
                  <input
                    type="url"
                    value={targetUrl}
                    onChange={(e) => setTargetUrl(e.target.value)}
                    className="input-field pr-12"
                    placeholder={LINK_TYPES.find(t => t.value === linkType)?.placeholder || 'https://...'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowUrl(!showUrl)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    aria-label={showUrl ? 'Hide URL' : 'Show URL'}
                  >
                    {showUrl ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                  </button>
                </div>
                {targetUrl && (
                  <p className="mt-1 text-sm text-gray-500">
                    Preview: <a href={targetUrl} target="_blank" rel="noopener noreferrer" className="text-primary-600 hover:underline flex items-center gap-1 inline-flex">
                      {showUrl ? targetUrl : '*'.repeat(Math.min(targetUrl.length, 30))}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </p>
                )}
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  {error}
                </div>
              )}

              <button
                onClick={handleActivate}
                disabled={loading || !targetUrl.trim()}
                className="btn-primary w-full py-4 text-lg flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Activating...
                  </>
                ) : (
                  <>
                    <Check className="w-5 h-5" />
                    Activate Now
                  </>
                )}
              </button>
            </div>
          )}

          {/* Find My Login Lookup */}
          <div className="border-t border-gray-100 pt-6">
            <h3 className="text-lg font-semibold text-gray-900">Find My Login</h3>
            <p className="mt-1 text-sm text-gray-600">
              Enter a Card ID to see which account owns it (email will be masked)
            </p>
            <form onSubmit={handleLookup} className="mt-4 flex gap-2">
              <input
                type="text"
                value={lookupCardId}
                onChange={(e) => setLookupCardId(e.target.value.toUpperCase())}
                className="input-field flex-1 text-uppercase font-mono"
                placeholder="Enter Card ID (e.g., TD84K2)"
                maxLength={8}
              />
              <button
                type="submit"
                disabled={loading || !lookupCardId.trim()}
                className="btn-secondary whitespace-nowrap"
              >
                Lookup
              </button>
            </form>

            {lookupResult && (
              <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                <p className="text-sm text-gray-700">
                  Owner: <span className="font-mono text-primary-600">{lookupResult.email}</span>
                </p>
              </div>
            )}
          </div>

          {/* Back to Dashboard */}
          {user && (
            <div className="border-t border-gray-100 pt-4">
              <Link href="/dashboard" className="btn-outline w-full flex items-center justify-center gap-2">
                <ArrowRight className="w-4 h-4" />
                Back to Dashboard
              </Link>
            </div>
          )}
        </div>
      )}

      {/* Step 3: Success */}
      {step === 'success' && (
        <div className="p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-green-100 rounded-full flex items-center justify-center">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900">Card Activated!</h2>
          <p className="mt-2 text-gray-600">{successMessage}</p>
          <p className="mt-4 text-sm text-gray-500">
            Your card is now live. Tap it with any NFC-enabled phone or scan the QR code to test.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/dashboard" className="btn-primary">
              View Dashboard
            </Link>
            <a href={`/c/${selectedCardId}`} target="_blank" rel="noopener noreferrer" className="btn-outline">
              Test Card
            </a>
          </div>
        </div>
      )}
    </div>
  )
}