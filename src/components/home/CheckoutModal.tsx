'use client'

import { useState } from 'react'
import { X, CheckCircle, AlertCircle, Loader2 } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { useAuth } from '@/components/providers/AuthProvider'
import Image from 'next/image'

interface Product {
  id: string
  name: string
  description: string
  price: number
  imageUrl: string
  category: 'Google Review Card' | 'Digital Business Card' | 'QR Standee'
}

interface CheckoutModalProps {
  product: Product
  onClose: () => void
  onSuccess: () => void
}

export function CheckoutModal({ product, onClose, onSuccess }: CheckoutModalProps) {
  const { user } = useAuth()
  const supabase = createClient()
  const [step, setStep] = useState<'form' | 'success'>('form')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: user?.email || '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    quantity: 1,
    utrNumber: '',
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const validateForm = (): boolean => {
    const requiredFields = ['name', 'phone', 'email', 'address', 'city', 'state', 'pincode', 'quantity', 'utrNumber']
    for (const field of requiredFields) {
      if (!formData[field as keyof typeof formData]) {
        setError(`Please fill in all required fields. ${field.charAt(0).toUpperCase() + field.slice(1)} is required.`)
        return false
      }
    }
    // Validate email format
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      setError('Please enter a valid email address.')
      return false
    }
    // Validate phone (basic 10 digit check)
    if (!/^\d{10}$/.test(formData.phone.replace(/\D/g, ''))) {
      setError('Please enter a valid 10-digit phone number.')
      return false
    }
    // Validate pincode (6 digits)
    if (!/^\d{6}$/.test(formData.pincode)) {
      setError('Please enter a valid 6-digit pincode.')
      return false
    }
    // Validate quantity
    if (formData.quantity < 1 || formData.quantity > 100) {
      setError('Quantity must be between 1 and 100.')
      return false
    }
    return true
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (!validateForm()) return

    setLoading(true)

    try {
      const totalAmount = product.price * formData.quantity

      const { data, error: orderError } = await supabase
        .from('orders')
        .insert({
          customer_name: formData.name.trim(),
          customer_phone: formData.phone.trim(),
          customer_email: formData.email.trim().toLowerCase(),
          customer_address: formData.address.trim(),
          customer_city: formData.city.trim(),
          customer_state: formData.state.trim(),
          customer_pincode: formData.pincode.trim(),
          quantity: formData.quantity,
          total_amount: totalAmount,
          utr_number: formData.utrNumber.trim(),
          payment_status: 'pending_approval',
          assigned_card_ids: null,
        })
        .select()
        .single()

      if (orderError) throw orderError

      setStep('success')
      onSuccess()
    } catch (err) {
      console.error('Checkout error:', err)
      setError('Failed to submit order. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (step === 'success') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
        <div className="bg-white rounded-2xl max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-4 bg-primary-100 rounded-full flex items-center justify-center">
            <CheckCircle className="w-8 h-8 text-primary-600" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">Order Submitted!</h3>
          <p className="mt-3 text-gray-600">
            Once we verify your payment, your Card ID will be assigned and ready to activate.
          </p>
          <p className="mt-2 text-sm text-gray-500">
            Order ID: <span className="font-mono text-gray-700">#{Date.now().toString().slice(-8)}</span>
          </p>
          <button
            onClick={onClose}
            className="mt-6 btn-primary w-full"
          >
            Continue Shopping
          </button>
        </div>
      </div>
    )
  }

  const totalAmount = product.price * formData.quantity

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-10 rounded-t-2xl">
          <h2 className="text-xl font-bold text-gray-900">Checkout - {product.name}</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            aria-label="Close checkout"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 text-red-700">
              <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
              <p className="text-sm">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="label">Full Name *</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className="input-field"
                required
                placeholder="John Doe"
              />
            </div>
            <div>
              <label htmlFor="phone" className="label">Phone Number *</label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className="input-field"
                required
                placeholder="9876543210"
                maxLength={10}
              />
            </div>
          </div>

          <div>
            <label htmlFor="email" className="label">Email Address *</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleInputChange}
              className="input-field"
              required
              placeholder="john@gmail.com"
            />
            <p className="mt-1.5 text-xs text-primary-600 bg-primary-50 px-3 py-2 rounded-lg">
              Use the same Gmail you will use to log in — your Card ID will automatically appear in your account once payment is approved.
            </p>
          </div>

          <div>
            <label htmlFor="address" className="label">Full Address *</label>
            <textarea
              id="address"
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              className="input-field min-h-[80px] resize-y"
              required
              placeholder="House/Flat No, Building, Street, Area"
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label htmlFor="city" className="label">City *</label>
              <input
                type="text"
                id="city"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
                className="input-field"
                required
                placeholder="Mumbai"
              />
            </div>
            <div>
              <label htmlFor="state" className="label">State *</label>
              <input
                type="text"
                id="state"
                name="state"
                value={formData.state}
                onChange={handleInputChange}
                className="input-field"
                required
                placeholder="Maharashtra"
              />
            </div>
            <div>
              <label htmlFor="pincode" className="label">Pincode *</label>
              <input
                type="text"
                id="pincode"
                name="pincode"
                value={formData.pincode}
                onChange={handleInputChange}
                className="input-field"
                required
                placeholder="400001"
                maxLength={6}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="quantity" className="label">Quantity *</label>
              <select
                id="quantity"
                name="quantity"
                value={formData.quantity}
                onChange={handleInputChange}
                className="input-field"
                required
              >
                {[1, 2, 3, 4, 5, 10, 20, 50, 100].map(q => (
                  <option key={q} value={q}>{q}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="utrNumber" className="label">UPI Transaction ID / UTR Number *</label>
              <input
                type="text"
                id="utrNumber"
                name="utrNumber"
                value={formData.utrNumber}
                onChange={handleInputChange}
                className="input-field"
                required
                placeholder="Enter UTR from your UPI app"
              />
            </div>
          </div>

          {/* UPI Payment Details */}
          <div className="bg-gray-50 rounded-xl p-6 border border-gray-100">
            <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              Payment Details
            </h4>
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-100">
                <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center overflow-hidden relative">
                  <Image
                    src="/upi-qr.jpg"
                    alt="UPI QR Code"
                    width={64}
                    height={64}
                    className="object-cover"
                    onError={(e) => {
                      const img = e.currentTarget
                      img.style.display = 'none'
                      const fallback = img.nextElementSibling as HTMLElement | null
                      if (fallback) fallback.style.display = 'flex'
                    }}
                  />
                  <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs absolute inset-0" style={{ display: 'none' }}>
                    QR Code
                  </div>
                </div>
                <div>
                  <p className="font-medium text-gray-900">UPI ID</p>
                  <p className="text-sm text-gray-600 font-mono break-all">yourupi@bank</p>
                </div>
              </div>
              <div className="flex items-center justify-between p-3 bg-white rounded-lg border border-gray-100">
                <div>
                  <p className="text-sm text-gray-500">Total Amount</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(totalAmount)}</p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Qty: {formData.quantity} × {formatCurrency(product.price)}</p>
                </div>
              </div>
            </div>
            <p className="mt-4 text-xs text-gray-500 text-center">
              Scan the QR code or send payment to <span className="font-mono">yourupi@bank</span>. 
              Enter the UTR/Transaction ID from your UPI app above.
            </p>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full py-4 text-lg"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Submitting...
              </>
            ) : (
              'Submit Order'
            )}
          </button>
        </form>
      </div>
    </div>
  )
}