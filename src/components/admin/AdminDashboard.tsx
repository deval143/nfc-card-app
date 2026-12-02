'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  Loader2, Download, Copy, CheckCircle, XCircle, Clock,
  Plus, Trash2, Search, FileText, CreditCard, QrCode,
  Users, Package, AlertCircle, Check, Eye, Settings
} from 'lucide-react'
import { generateCardId, formatCurrency, formatDate, maskEmail } from '@/lib/utils'
import QRCode from 'qrcode'
import { jsPDF } from 'jspdf'
import Papa from 'papaparse'
import { Card, Order, CardStatus } from '@/lib/types'

const TABS = [
  { id: 'generator', label: 'Batch QR Generator', icon: QrCode },
  { id: 'manage', label: 'Manage Cards', icon: CreditCard },
  { id: 'orders', label: 'Customer Orders', icon: Package },
] as const

type TabId = typeof TABS[number]['id']

export function AdminDashboard() {
  const supabase = createClient()
  const [activeTab, setActiveTab] = useState<TabId>('generator')
  const [loading, setLoading] = useState(false)

  // Generator state
  const [prefix, setPrefix] = useState('TD')
  const [quantity, setQuantity] = useState(50)
  const [baseDomain, setBaseDomain] = useState(typeof window !== 'undefined' ? window.location.origin : '')
  const [generatedCards, setGeneratedCards] = useState<Array<{ card_id: string; qrUrl: string }>>([])
  const [generating, setGenerating] = useState(false)

  // Manage Cards state
  const [allCards, setAllCards] = useState<Card[]>([])
  const [cardsLoading, setCardsLoading] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<CardStatus | 'all'>('all')

  // Orders state
  const [orders, setOrders] = useState<Order[]>([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [approvingOrderId, setApprovingOrderId] = useState<string | null>(null)
  const [rejectingOrderId, setRejectingOrderId] = useState<string | null>(null)

  // Fetch data on mount
  useEffect(() => {
    fetchCards()
    fetchOrders()
  }, [])

  const fetchCards = async () => {
    setCardsLoading(true)
    try {
      const { data, error } = await supabase
        .from('cards')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setAllCards(data || [])
    } catch (err) {
      console.error('Failed to fetch cards:', err)
    } finally {
      setCardsLoading(false)
    }
  }

  const fetchOrders = async () => {
    setOrdersLoading(true)
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setOrders(data || [])
    } catch (err) {
      console.error('Failed to fetch orders:', err)
    } finally {
      setOrdersLoading(false)
    }
  }

  // Tab 1: Batch QR Generator
  const handleGenerateBatch = async () => {
    if (quantity < 1 || quantity > 500) {
      alert('Quantity must be between 1 and 500')
      return
    }

    setGenerating(true)
    const newCards: Array<{ card_id: string; qrUrl: string }> = []
    const cardIds: string[] = []

    try {
      // Generate unique card IDs
      for (let i = 0; i < quantity; i++) {
        let cardId: string
        let attempts = 0
        do {
          cardId = generateCardId(prefix)
          attempts++
          if (attempts > 100) throw new Error('Failed to generate unique ID')
        } while (cardIds.includes(cardId) || allCards.some(c => c.card_id === cardId))
        cardIds.push(cardId)
      }

      // Insert into database
      const cardsToInsert = cardIds.map(card_id => ({
        card_id,
        is_activated: false,
        status: 'available' as CardStatus,
        link_type: null,
        target_url: null,
        user_id: null,
        owner_email: null,
        order_id: null,
      }))

      const { error } = await supabase.from('cards').insert(cardsToInsert)
      if (error) throw error

      // Generate QR codes
      for (const card_id of cardIds) {
        const qrUrl = `${baseDomain}/c/${card_id}`
        const qrDataUrl = await QRCode.toDataURL(qrUrl, {
          width: 256,
          margin: 2,
          color: { dark: '#000000', light: '#ffffff' },
        })
        newCards.push({ card_id, qrUrl: qrDataUrl })
      }

      setGeneratedCards(newCards)
      await fetchCards()
    } catch (err) {
      console.error('Generation error:', err)
      alert('Failed to generate batch. Please try again.')
    } finally {
      setGenerating(false)
    }
  }

  const downloadCSV = () => {
    if (generatedCards.length === 0) return
    const csv = Papa.unparse(generatedCards.map(c => ({
      card_id: c.card_id,
      qr_url: `${baseDomain}/c/${c.card_id}`,
    })))
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `cards_batch_${Date.now()}.csv`
    link.click()
  }

  const downloadPrintableSheet = () => {
    if (generatedCards.length === 0) return

    const pdf = new jsPDF('p', 'mm', 'a4')
    const pageWidth = 210
    const pageHeight = 297
    const margin = 15
    const cardSize = 45
    const gap = 8
    const cols = 4
    const rows = 5
    const cardsPerPage = cols * rows

    generatedCards.forEach((card, index) => {
      const pageIndex = Math.floor(index / cardsPerPage)
      const cardIndex = index % cardsPerPage
      const col = cardIndex % cols
      const row = Math.floor(cardIndex / cols)

      if (pageIndex > 0 && cardIndex === 0) {
        pdf.addPage()
      }

      const x = margin + col * (cardSize + gap)
      const y = margin + row * (cardSize + gap) + (pageIndex > 0 ? 0 : 0)

      // Add QR code
      pdf.addImage(card.qrUrl, 'PNG', x, y, cardSize, cardSize)

      // Add Card ID text
      pdf.setFontSize(8)
      pdf.setFont('helvetica', 'bold')
      pdf.text(card.card_id, x + cardSize / 2, y + cardSize + 4, { align: 'center' })
    })

    pdf.save(`qr_sheet_${Date.now()}.pdf`)
  }

  // Tab 2: Manage Cards
  const filteredCards = allCards.filter(card => {
    const matchesSearch = card.card_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      card.target_url?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      card.owner_email?.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || card.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const getStatusConfig = (status: CardStatus) => {
    switch (status) {
      case 'activated':
        return { label: 'Activated', icon: CheckCircle, color: 'text-green-600 bg-green-100' }
      case 'assigned':
        return { label: 'Assigned', icon: Clock, color: 'text-blue-600 bg-blue-100' }
      default:
        return { label: 'Available', icon: CreditCard, color: 'text-gray-600 bg-gray-100' }
    }
  }

  // Tab 3: Customer Orders
  const handleApproveOrder = async (order: Order) => {
    setApprovingOrderId(order.id)
    try {
      // Get available cards
      let { data: availableCards } = await supabase
        .from('cards')
        .select('*')
        .eq('status', 'available')
        .limit(order.quantity)

      // If not enough, generate new ones
      if (!availableCards || availableCards.length < order.quantity) {
        const needed = order.quantity - (availableCards?.length || 0)
        const newCardIds: string[] = []
        for (let i = 0; i < needed; i++) {
          let cardId: string
          let attempts = 0
          do {
            cardId = generateCardId('TD')
            attempts++
          } while (allCards.some(c => c.card_id === cardId) || newCardIds.includes(cardId) || attempts > 100)
          newCardIds.push(cardId)
        }

        const { data: newCards } = await supabase
          .from('cards')
          .insert(newCardIds.map(card_id => ({
            card_id,
            is_activated: false,
            status: 'available',
            link_type: null,
            target_url: null,
            user_id: null,
            owner_email: null,
            order_id: null,
          })))
          .select()

        availableCards = [...(availableCards || []), ...(newCards || [])]
      }

      const cardsToAssign = availableCards!.slice(0, order.quantity)
      const assignedCardIds = cardsToAssign.map(c => c.card_id)

      // Update cards
      for (const card of cardsToAssign) {
        await supabase
          .from('cards')
          .update({
            status: 'assigned',
            order_id: order.id,
            owner_email: order.customer_email.toLowerCase().trim(),
          })
          .eq('id', card.id)
      }

      // Update order
      await supabase
        .from('orders')
        .update({
          payment_status: 'approved',
          assigned_card_ids: assignedCardIds,
        })
        .eq('id', order.id)

      await fetchOrders()
      await fetchCards()
    } catch (err) {
      console.error('Approval error:', err)
      alert('Failed to approve order')
    } finally {
      setApprovingOrderId(null)
    }
  }

  const handleRejectOrder = async (orderId: string) => {
    setRejectingOrderId(orderId)
    try {
      await supabase
        .from('orders')
        .update({ payment_status: 'rejected' })
        .eq('id', orderId)
      await fetchOrders()
    } catch (err) {
      console.error('Rejection error:', err)
      alert('Failed to reject order')
    } finally {
      setRejectingOrderId(null)
    }
  }

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
          <Settings className="w-8 h-8 text-primary-600" />
          Admin Dashboard
        </h1>
        <p className="mt-2 text-gray-600">Manage cards, batches, and customer orders</p>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
        <div className="border-b border-gray-100">
          <nav className="flex -mb-px" aria-label="Admin tabs">
            {TABS.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-primary-500 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Tab 1: Batch QR Generator */}
          {activeTab === 'generator' && (
            <div className="space-y-6">
              <div className="grid gap-6 md:grid-cols-3">
                <div>
                  <label className="label">Prefix</label>
                  <input
                    type="text"
                    value={prefix}
                    onChange={e => setPrefix(e.target.value.toUpperCase())}
                    className="input-field text-uppercase font-mono"
                    maxLength={3}
                    placeholder="TD"
                  />
                </div>
                <div>
                  <label className="label">Quantity</label>
                  <input
                    type="number"
                    value={quantity}
                    onChange={e => setQuantity(parseInt(e.target.value) || 0)}
                    className="input-field"
                    min={1}
                    max={500}
                  />
                </div>
                <div>
                  <label className="label">Base Domain</label>
                  <input
                    type="url"
                    value={baseDomain}
                    onChange={e => setBaseDomain(e.target.value)}
                    className="input-field"
                    placeholder="https://yourdomain.com"
                  />
                </div>
              </div>

              <button
                onClick={handleGenerateBatch}
                disabled={generating || quantity < 1}
                className="btn-primary px-8 py-3 flex items-center gap-2"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Plus className="w-5 h-5" />
                    Generate Batch
                  </>
                )}
              </button>

              {generatedCards.length > 0 && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-gray-900">
                      Generated {generatedCards.length} Cards
                    </h3>
                    <div className="flex gap-2">
                      <button onClick={downloadCSV} className="btn-secondary text-sm flex items-center gap-2">
                        <Download className="w-4 h-4" />
                        Download CSV
                      </button>
                      <button onClick={downloadPrintableSheet} className="btn-secondary text-sm flex items-center gap-2">
                        <FileText className="w-4 h-4" />
                        Printable PDF
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 max-h-96 overflow-y-auto">
                    {generatedCards.map((card) => (
                      <div key={card.card_id} className="text-center p-3 bg-gray-50 rounded-lg border border-gray-100">
                        <img src={card.qrUrl} alt={`QR for ${card.card_id}`} className="w-24 h-24 mx-auto mb-2" />
                        <p className="font-mono text-sm font-semibold text-gray-900">{card.card_id}</p>
                        <p className="text-xs text-gray-500 truncate">{card.qrUrl}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Manage Cards */}
          {activeTab === 'manage' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="input-field pl-10"
                    placeholder="Search by Card ID, URL, or email..."
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value as CardStatus | 'all')}
                  className="input-field w-auto"
                >
                  <option value="all">All Statuses</option>
                  <option value="available">Available</option>
                  <option value="assigned">Assigned</option>
                  <option value="activated">Activated</option>
                </select>
              </div>

              {cardsLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="text-left text-sm font-medium text-gray-500 border-b border-gray-100">
                        <th className="pb-3 px-2">Card ID</th>
                        <th className="pb-3 px-2">Status</th>
                        <th className="pb-3 px-2">Owner</th>
                        <th className="pb-3 px-2">Link Type</th>
                        <th className="pb-3 px-2">Target URL</th>
                        <th className="pb-3 px-2">Order ID</th>
                        <th className="pb-3 px-2">Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredCards.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-12 text-center text-gray-500">No cards found</td>
                        </tr>
                      ) : (
                        filteredCards.map((card) => {
                          const statusConfig = getStatusConfig(card.status)
                          const StatusIcon = statusConfig.icon
                          return (
                            <tr key={card.id} className="border-b border-gray-50 hover:bg-gray-50">
                              <td className="py-3 px-2 font-mono text-sm font-medium text-gray-900">{card.card_id}</td>
                              <td className="py-3 px-2">
                                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${statusConfig.color}`}>
                                  <StatusIcon className="w-3 h-3" />
                                  {statusConfig.label}
                                </span>
                              </td>
                              <td className="py-3 px-2 text-sm text-gray-600">
                                {card.owner_email ? maskEmail(card.owner_email) : card.user_id ? 'Linked User' : '—'}
                              </td>
                              <td className="py-3 px-2 text-sm text-gray-600">{card.link_type || '—'}</td>
                              <td className="py-3 px-2 text-sm text-gray-600 truncate max-w-xs">{card.target_url || '—'}</td>
                              <td className="py-3 px-2 text-sm text-gray-600 font-mono">{card.order_id?.slice(0, 8) + '...' || '—'}</td>
                              <td className="py-3 px-2 text-sm text-gray-500">{formatDate(card.created_at)}</td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="text-sm text-gray-500 text-center">
                Showing {filteredCards.length} of {allCards.length} cards
              </div>
            </div>
          )}

          {/* Tab 3: Customer Orders */}
          {activeTab === 'orders' && (
            <div className="space-y-6">
              {ordersLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 text-primary-600 animate-spin" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="text-left text-sm font-medium text-gray-500 border-b border-gray-100">
                        <th className="pb-3 px-2">Order ID</th>
                        <th className="pb-3 px-2">Customer</th>
                        <th className="pb-3 px-2">Phone</th>
                        <th className="pb-3 px-2">Address</th>
                        <th className="pb-3 px-2">Product Qty</th>
                        <th className="pb-3 px-2">Amount</th>
                        <th className="pb-3 px-2">UTR Number</th>
                        <th className="pb-3 px-2">Status</th>
                        <th className="pb-3 px-2">Assigned Cards</th>
                        <th className="pb-3 px-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="py-12 text-center text-gray-500">No orders yet</td>
                        </tr>
                      ) : (
                        orders.map((order) => {
                          const statusConfig = {
                            approved: { label: 'Approved', icon: CheckCircle, color: 'text-green-600 bg-green-100' },
                            rejected: { label: 'Rejected', icon: XCircle, color: 'text-red-600 bg-red-100' },
                            pending_approval: { label: 'Pending', icon: Clock, color: 'text-yellow-600 bg-yellow-100' },
                          }[order.payment_status]
                          const StatusIcon = statusConfig.icon

                          return (
                            <tr key={order.id} className="border-b border-gray-50 hover:bg-gray-50">
                              <td className="py-3 px-2 font-mono text-sm text-gray-900">{order.id.slice(0, 8)}...</td>
                              <td className="py-3 px-2">
                                <div>
                                  <p className="font-medium text-gray-900">{order.customer_name}</p>
                                  <p className="text-sm text-gray-500">{order.customer_email}</p>
                                </div>
                              </td>
                              <td className="py-3 px-2 text-sm text-gray-600">{order.customer_phone}</td>
                              <td className="py-3 px-2 text-sm text-gray-600 max-w-xs truncate">
                                {order.customer_address}, {order.customer_city}, {order.customer_state} - {order.customer_pincode}
                              </td>
                              <td className="py-3 px-2 text-sm text-gray-600">{order.quantity}</td>
                              <td className="py-3 px-2 font-medium text-gray-900">{formatCurrency(order.total_amount)}</td>
                              <td className="py-3 px-2 text-sm font-mono text-gray-600">{order.utr_number || '—'}</td>
                              <td className="py-3 px-2">
                                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${statusConfig.color}`}>
                                  <StatusIcon className="w-3 h-3" />
                                  {statusConfig.label}
                                </span>
                              </td>
                              <td className="py-3 px-2">
                                {order.assigned_card_ids && order.assigned_card_ids.length > 0 ? (
                                  <div className="flex flex-wrap gap-1">
                                    {order.assigned_card_ids.map((cardId, idx) => (
                                      <span key={idx} className="font-mono text-xs px-2 py-1 bg-primary-50 text-primary-700 rounded">
                                        {cardId}
                                      </span>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-gray-400">—</span>
                                )}
                              </td>
                              <td className="py-3 px-2">
                                {order.payment_status === 'pending_approval' && (
                                  <div className="flex gap-2">
                                    <button
                                      onClick={() => handleApproveOrder(order)}
                                      disabled={approvingOrderId === order.id}
                                      className="btn-primary text-xs py-1.5 px-3 flex items-center gap-1"
                                    >
                                      {approvingOrderId === order.id ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                      ) : (
                                        <>
                                          <Check className="w-3 h-3" />
                                          Approve
                                        </>
                                      )}
                                    </button>
                                    <button
                                      onClick={() => handleRejectOrder(order.id)}
                                      disabled={rejectingOrderId === order.id}
                                      className="btn-secondary text-xs py-1.5 px-3 text-red-600 border-red-300 hover:bg-red-50 flex items-center gap-1"
                                    >
                                      {rejectingOrderId === order.id ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                      ) : (
                                        <>
                                          <XCircle className="w-3 h-3" />
                                          Reject
                                        </>
                                      )}
                                    </button>
                                  </div>
                                )}
                                {order.payment_status === 'approved' && (
                                  <button
                                    onClick={() => copyToClipboard(order.assigned_card_ids?.join(', ') || '')}
                                    className="btn-outline text-xs py-1.5 px-3 flex items-center gap-1"
                                  >
                                    <Copy className="w-3 h-3" />
                                    Copy IDs
                                  </button>
                                )}
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}