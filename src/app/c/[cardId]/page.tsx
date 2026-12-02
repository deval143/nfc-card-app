import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { notFound } from 'next/navigation'

export async function generateStaticParams() {
  return []
}

export default async function CardRedirectPage({
  params,
}: {
  params: Promise<{ cardId: string }>
}) {
  const { cardId } = await params
  const supabase = createClient()

  const { data: card, error } = await supabase
    .from('cards')
    .select('is_activated, target_url, card_id')
    .eq('card_id', cardId.toUpperCase())
    .single()

  if (error || !card) {
    notFound()
  }

  if (card.is_activated && card.target_url) {
    redirect(card.target_url)
  }

  redirect(`/activate?code=${card.card_id}`)
}