'use client'

import Image from 'next/image'
import { ShoppingCart, CreditCard, QrCode } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { useAuth } from '@/components/providers/AuthProvider'
import { useState } from 'react'
import { CheckoutModal } from './CheckoutModal'

interface Product {
  id: string
  name: string
  description: string
  price: number
  imageUrl: string
  category: 'Google Review Card' | 'Digital Business Card' | 'QR Standee'
}

interface ProductCardProps {
  product: Product
  onTrackOrder: () => void
}

export function ProductCard({ product, onTrackOrder }: ProductCardProps) {
  const { user, loading } = useAuth()
  const [showCheckout, setShowCheckout] = useState(false)

  const handleBuyNow = () => {
    if (loading) return
    if (!user) {
      // Store the product ID in sessionStorage to redirect after login
      sessionStorage.setItem('pendingProductId', product.id)
      // Redirect to login with callback to home page (checkout is a modal there)
      window.location.href = '/auth/login?redirect=/'
      return
    }
    setShowCheckout(true)
  }

  const icons = {
    'Google Review Card': CreditCard,
    'Digital Business Card': CreditCard,
    'QR Standee': QrCode,
  }

  const Icon = icons[product.category]

  return (
    <div className="card flex flex-col">
      <div className="relative h-48 overflow-hidden">
        <Image
          src={product.imageUrl}
          alt={product.name}
          fill
          className="object-cover transition-transform duration-300 hover:scale-105"
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        <div className="absolute top-3 left-3">
          <span className="px-2 py-1 text-xs font-medium text-white bg-primary-600 rounded-full">
            {product.category}
          </span>
        </div>
      </div>

      <div className="flex-1 p-6 flex flex-col">
        <div className="flex items-center gap-2 mb-3">
          <Icon className="w-5 h-5 text-primary-600" aria-hidden="true" />
          <h3 className="text-lg font-semibold text-gray-900">{product.name}</h3>
        </div>
        <p className="text-gray-600 text-sm mb-4 flex-1">{product.description}</p>
        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <span className="text-2xl font-bold text-gray-900">{formatCurrency(product.price)}</span>
          <button
            onClick={handleBuyNow}
            disabled={loading}
            className="btn-primary px-6 py-2 text-sm flex items-center gap-2"
          >
            <ShoppingCart className="w-4 h-4" aria-hidden="true" />
            Buy Now
          </button>
        </div>
      </div>

      {showCheckout && (
        <CheckoutModal
          product={product}
          onClose={() => setShowCheckout(false)}
          onSuccess={() => setShowCheckout(false)}
        />
      )}
    </div>
  )
}