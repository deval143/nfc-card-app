'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Loader2, CheckCircle, AlertCircle, Eye, EyeOff, ExternalLink, Edit2, Copy, Check, CreditCard, Link2, RotateCcw, Trash2 } from 'lucide-react'
import { formatDate, maskEmail } from '@/lib/utils'
import { Card, LinkType } from '@/lib/types'
import { useAuth } from '@/components/providers/AuthProvider'

interface DashboardContentProps {
  user: any
}

export function DashboardContent({ user }: DashboardContentProps) {
  const supabase = createClient()
  const { refreshUser } = useAuth()
  const [cards, setCards] = useState<Card[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [editingCardId, setEditingCardId] = useState<string | null>(null)
  const [editData, setEditData] = useState<{ linkType: LinkType; targetUrl: string }>({ linkType: 'Custom', targetUrl: '' })
  const [showEditUrl, setShowEditUrl] = useState(false)
  const [togglingCardId, setTogglingCardId] = useState<string | null>(null)

  const LINK_TYPES: LinkType[] = ['Google Review', 'WhatsApp', 'UPI', 'Instagram', 'Custom']

  const fetchCards = async () => {
    if (!user) return

    try {
      const { data, error } = await supabase
        .from('cards')
        .select('*')
        .or(`owner_email.eq.${user.email?.toLowerCase()},user_id.eq.${user.id}`)
        .order('created_at', { ascending: false })

      if (error) throw error

      // Link user_id to cards that only have owner_email
      const cardsToUpdate = data?.filter(c => c.user_id === null && c.owner_email === user.email?.toLowerCase()) || []
      for (const card of cardsToUpdate) {
        await supabase
          .from('cards')
          .update({ user_id: user.id })
          .eq('id', card.id)
      }

      setCards(data || [])
    } catch (err) {
      console.error('Failed to fetch cards:', err)
      setError('Failed to load your cards. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCards()
  }, [user])

  const handleEdit = (card: Card) => {
    setEditingCardId(card.card_id)
    setEditData({
      linkType: card.link_type || 'Custom',
      targetUrl: card.target_url || '',
    })
    setShowEditUrl(false)
  }

  const handleSaveEdit = async (cardId: string) => {
    if (!editData.targetUrl.trim()) {
      setError('Please enter a destination URL')
      return
    }

    try {
      new URL(editData.targetUrl)
    } catch {
      setError('Please enter a valid URL')
      return
    }

    setLoading(true)
    try {
      const { error } = await supabase
        .from('cards')
        .update({
          link_type: editData.linkType,
          target_url: editData.targetUrl.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq('card_id', cardId)

      if (error) throw error

      setCards(prev => prev.map(c =>
        c.card_id === cardId ? { ...c, link_type: editData.linkType, target_url: editData.targetUrl.trim() } : c
      ))
      setEditingCardId(null)
      setError(null)
    } catch (err) {
      console.error('Failed to update card:', err)
      setError('Failed to update card. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleActive = async (card: Card) => {
    setTogglingCardId(card.card_id)
    try {
      const { error } = await supabase
        .from('cards')
        .update({
          is_activated: !card.is_activated,
          updated_at: new Date().toISOString(),
        })
        .eq('card_id', card.card_id)

      if (error) throw error

      setCards(prev => prev.map(c =>
        c.card_id === card.card_id ? { ...c, is_activated: !card.is_activated } : c
      ))
    } catch (err) {
      console.error('Failed to toggle card:', err)
      setError('Failed to update card status')
    } finally {
      setTogglingCardId(null)
    }
  }

  const handleActivate = async (card: Card) => {
    if (!editData.targetUrl.trim()) {
      setError('Please enter a destination URL')
      return
    }

    try {
      new URL(editData.targetUrl)
    } catch {
      setError('Please enter a valid URL')
      return
    }

    setLoading(true)
    try {
      const { error } = await supabase
        .from('cards')
        .update({
          is_activated: true,
          link_type: editData.linkType,
          target_url: editData.targetUrl.trim(),
          user_id: user.id,
          status: 'activated',
          updated_at: new Date().toISOString(),
        })
        .eq('card_id', card.card_id)

      if (error) throw error

      setCards(prev => prev.map(c =>
        c.card_id === card.card_id
          ? { ...c, is_activated: true, link_type: editData.linkType, target_url: editData.targetUrl.trim(), status: 'activated' }
          : c
      ))
      setEditingCardId(null)
      setError(null)
      await refreshUser()
    } catch (err) {
      console.error('Failed to activate card:', err)
      setError('Failed to activate card. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  const readyToActivate = cards.filter(c => !c.is_activated)
  const activeCards = cards.filter(c => c.is_activated)

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Cards</h1>
          <p className="mt-1 text-gray-600">Manage and activate your NFC cards and QR standees</p>
        </div>
        <a href="/activate" className="btn-primary">
          <CreditCard className="w-4 h-4 mr-2" />
          Activate New Card
        </a>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          {error}
          <button onClick={() => setError(null)} className="ml-auto text-red-500 hover:text-red-700">×</button>
        </div>
      )}

      {/* Ready to Activate Section */}
      {readyToActivate.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-yellow-600" />
            Ready to Activate ({readyToActivate.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {readyToActivate.map((card) => (
              <CardEditor
                key={card.card_id}
                card={card}
                isEditing={editingCardId === card.card_id}
                editData={editingCardId === card.card_id ? editData : { linkType: card.link_type || 'Custom', targetUrl: card.target_url || '' }}
                showUrl={showEditUrl}
                onEdit={() => handleEdit(card)}
                onSave={() => handleSaveEdit(card.card_id)}
                onCancel={() => setEditingCardId(null)}
                onActivate={() => handleActivate(card)}
                onUrlChange={(url) => setEditData(prev => ({ ...prev, targetUrl: url }))}
                onLinkTypeChange={(type) => setEditData(prev => ({ ...prev, linkType: type }))}
                onToggleUrl={() => setShowEditUrl(!showEditUrl)}
                loading={loading}
              />
            ))}
          </div>
        </section>
      )}

      {/* Active Cards Section */}
      {activeCards.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-green-600" />
            Active Cards ({activeCards.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {activeCards.map((card) => (
              <ActiveCardDisplay
                key={card.card_id}
                card={card}
                onEdit={() => handleEdit(card)}
                onToggle={() => handleToggleActive(card)}
                onCopy={() => copyToClipboard(`${window.location.origin}/c/${card.card_id}`)}
                toggling={togglingCardId === card.card_id}
              />
            ))}
          </div>
        </section>
      )}

      {cards.length === 0 && (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <CreditCard className="w-16 h-16 mx-auto text-gray-300" />
          <h3 className="mt-4 text-lg font-medium text-gray-900">No cards yet</h3>
          <p className="mt-2 text-gray-600">
            Order a card from our storefront or activate a card you already have.
          </p>
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <a href="/" className="btn-primary">Browse Products</a>
            <a href="/activate" className="btn-outline">Activate Card</a>
          </div>
        </div>
      )}
    </div>
  )
}

// Card Editor Component for unactivated cards
function CardEditor({
  card,
  isEditing,
  editData,
  showUrl,
  onEdit,
  onSave,
  onCancel,
  onActivate,
  onUrlChange,
  onLinkTypeChange,
  onToggleUrl,
  loading,
}: {
  card: Card
  isEditing: boolean
  editData: { linkType: LinkType; targetUrl: string }
  showUrl: boolean
  onEdit: () => void
  onSave: () => void
  onCancel: () => void
  onActivate: () => void
  onUrlChange: (url: string) => void
  onLinkTypeChange: (type: LinkType) => void
  onToggleUrl: () => void
  loading: boolean
}) {
  const LINK_TYPES: LinkType[] = ['Google Review', 'WhatsApp', 'UPI', 'Instagram', 'Custom']

  if (!isEditing) {
    return (
      <div className="card p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <span className="font-mono text-xl font-semibold text-gray-900">{card.card_id}</span>
            <span className="ml-3 px-2 py-0.5 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
              Not Activated
            </span>
          </div>
          <button onClick={onEdit} className="p-2 text-gray-400 hover:text-gray-600 transition-colors" aria-label="Edit">
            <Edit2 className="w-5 h-5" />
          </button>
        </div>
        <p className="text-gray-600 mb-4">This card is assigned to your account. Configure the link and activate it.</p>
        <button onClick={onEdit} className="btn-primary w-full">
          Configure & Activate
        </button>
      </div>
    )
  }

  return (
    <div className="card p-6 space-y-4 border-primary-200 bg-primary-50">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xl font-semibold text-gray-900">{card.card_id}</span>
        <button onClick={onCancel} className="p-2 text-gray-400 hover:text-gray-600" aria-label="Cancel">
          <RotateCcw className="w-5 h-5" />
        </button>
      </div>

      <div>
        <label className="label">Link Type</label>
        <select
          value={editData.linkType}
          onChange={(e) => onLinkTypeChange(e.target.value as LinkType)}
          className="input-field"
          disabled={loading}
        >
          {LINK_TYPES.map(type => (
            <option key={type} value={type}>{type}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="label">Destination URL</label>
        <div className="relative">
          <input
            type="url"
            value={editData.targetUrl}
            onChange={(e) => onUrlChange(e.target.value)}
            className="input-field pr-12"
            placeholder="https://..."
            disabled={loading}
          />
          <button
            type="button"
            onClick={onToggleUrl}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            disabled={loading}
          >
            {showUrl ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>
        </div>
        {editData.targetUrl && (
          <a href={editData.targetUrl} target="_blank" rel="noopener noreferrer" className="mt-1 text-sm text-primary-600 hover:underline flex items-center gap-1 inline-flex">
            {showUrl ? editData.targetUrl : '*'.repeat(Math.min(editData.targetUrl.length, 30))}
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>

      <div className="flex gap-3 pt-2">
        <button onClick={onSave} disabled={loading || !editData.targetUrl.trim()} className="btn-secondary flex-1">
          Save
        </button>
        <button onClick={onActivate} disabled={loading || !editData.targetUrl.trim()} className="btn-primary flex-1">
          <Check className="w-4 h-4 mr-2" />
          Activate Now
        </button>
      </div>
    </div>
  )
}

// Active Card Display Component
function ActiveCardDisplay({
  card,
  onEdit,
  onToggle,
  onCopy,
  toggling,
}: {
  card: Card
  onEdit: () => void
  onToggle: () => void
  onCopy: () => void
  toggling: boolean
}) {
  return (
    <div className="card p-6">
      <div className="flex items-start justify-between mb-4">
        <div>
          <span className="font-mono text-xl font-semibold text-gray-900">{card.card_id}</span>
          <span className="ml-3 px-2 py-0.5 text-xs font-medium bg-green-100 text-green-800 rounded-full">
            Active
          </span>
        </div>
      </div>

      <div className="space-y-3 mb-4">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Link2 className="w-4 h-4 text-gray-400" />
          <span className="font-medium text-gray-900">{card.link_type}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <ExternalLink className="w-4 h-4 text-gray-400" />
          <a
            href={card.target_url || '#'}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-600 hover:underline truncate block"
          >
            {card.target_url}
          </a>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <CreditCard className="w-4 h-4 text-gray-400" />
          <span className="font-mono text-sm">
            {window.location.origin}/c/{card.card_id}
          </span>
          <button onClick={onCopy} className="ml-auto p-1 text-gray-400 hover:text-gray-600" aria-label="Copy link">
            <Copy className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={onEdit} className="btn-outline flex-1" disabled={toggling}>
          Edit Link
        </button>
        <button onClick={onToggle} className="btn-secondary flex-1" disabled={toggling}>
          {toggling ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Deactivate'}
        </button>
      </div>
    </div>
  )
}