import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

export default async function AuthCallbackPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; next?: string; error?: string; error_description?: string }>
}) {
  const { code, next, error, error_description } = await searchParams

  if (error) {
    console.error('Auth error:', error, error_description)
    redirect(`/activate?error=${encodeURIComponent(error_description || error)}`)
  }

  if (code) {
    const supabase = createClient()
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)

    if (exchangeError) {
      console.error('Code exchange error:', exchangeError)
      redirect(`/activate?error=${encodeURIComponent(exchangeError.message)}`)
    }
  }

  // Redirect to the next page or activate page
  redirect(next || '/activate')
}