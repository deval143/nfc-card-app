'use client'

import { useState } from 'react'
import { X, Search, Loader2, CheckCircle, XCircle, Clock, CreditCard } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { formatDate, maskEmail } from '@/lib/utils'

interface TrackOrderModalProps {
  onClose: () => void
}

export function TrackOrderModal({ onClose }: TrackOrderModalProps) {
  const supabase = createClient()
  const [searchType, setSearchType] = useState<'phone' | 'utr'>('phone')
  const [searchValue, setSearchValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [order, setOrder] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setOrder(null)

    if (!searchValue.trim()) {
      setError('Please enter a phone number or UTR number')
      return
    }

    setLoading(true)

    try {
      let query = supabase.from('orders').select('*')

      if (searchType === 'phone') {
        query = query.eq('customer_phone', searchValue.trim())
      } else {
        query = query.eq('utr_number', searchValue.trim())
      }

      const { data, error: fetchError } = await query.order('created_at', { ascending: false }).limit(1).single()

      if (fetchError) {
        if (fetchError.code === 'PGRST116') {
          setError('No order found with the provided details.')
        } else {
          throw fetchError
        }
      } else {
        setOrder(data)
      }
    } catch (err) {
      console.error('Track order error:', err)
      setError('Failed to search. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'approved':
        return { label: 'Approved', icon: CheckCircle, color: 'text-green-600 bg-green-100' }
      case 'rejected':
        return { label: 'Rejected', icon: XCircle, color: 'text-red-600 bg-red-100' }
      default:
        return { label: 'Pending Approval', icon: Clock, color: 'text-yellow-600 bg-yellow-100' }
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-10 rounded-t-2xl">
          <h2 className="text-xl font-bold text-gray-900">Track Your Order</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {!order ? (
            <form onSubmit={handleSearch} className="space-y-4">
              <div>
                <label className="label">Search By</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSearchType('phone')}
                    className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      searchType === 'phone'
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Phone Number
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchType('utr')}
                    className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                      searchType === 'utr'
                        ? 'bg-primary-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    UTR Number
                  </button>
                </div>
              </div>

              <div>
                <label className="label">
                  {searchType === 'phone' ? 'Phone Number' : 'UTR Number'} *
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    value={searchValue}
                    onChange={(e) => setSearchValue(e.target.value)}
                    className="input-field pl-10"
                    placeholder={searchType === 'phone' ? 'Enter your phone number' : 'Enter UTR number from payment'}
                    required
                  />
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-primary w-full py-3"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                    Searching...
                  </>
                ) : (
                  'Track Order'
                )}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                <div className="flex items-center justify-between mb-3">
                  <span className="font-medium text-gray-900">Order ID</span>
                  <span className="font-mono text-sm text-gray-600">#{order.id.slice(-8)}</span>
                </div>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-medium text-gray-900">Date</span>
                  <span className="text-sm text-gray-600">{formatDate(order.created_at)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-900">Status</span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusConfig(order.payment_status).color}`}>
                    {getStatusConfig(order.payment_status).label}
                  </span>
                </div>
              </div>

              {order.payment_status === 'approved' && order.assigned_card_ids && order.assigned_card_ids.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-primary-600" />
                    Assigned Card(s)
                  </h4>
                  {order.assigned_card_ids.map((cardId: string, index: number) => (
                    <div key={index} className="p-3 bg-primary-50 border border-primary-100 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-lg font-semibold text-primary-800">{cardId}</span>
                      </div>
                      <a
                        href={`/activate?code=${cardId}`}
                        className="btn-primary w-full text-center text-sm py-2"
                      >
                        Activate Now
                      </a>
                    </div>
                  ))}
                </div>
              )}

              {order.payment_status === 'pending_approval' && (
                <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <p className="text-yellow-800 text-sm">
                    Your payment is under review. Once approved, your Card ID will be assigned and you'll be able to activate it.
                  </p>
                </div>
              )}

              {order.payment_status === 'rejected' && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-800 text-sm">
                    Your payment was not approved. Please contact support or place a new order.
                  </p>
                </div>
              )}

              <button
                onClick={() => setOrder(null)}
                className="btn-outline w-full mt-4"
              >
                Search Another Order
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}