'use client'

import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { ProductCard } from '@/components/home/ProductCard'
import { TrackOrderModal } from '@/components/home/TrackOrderModal'
import { CheckoutModal } from '@/components/home/CheckoutModal'
import { useState, useEffect } from 'react'

const products = [
  {
    id: 'google-review-card',
    name: 'Google Review Card',
    description: 'NFC card that opens your Google Review page instantly. Perfect for collecting 5-star reviews.',
    price: 499,
    imageUrl: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=400&h=300&fit=crop',
    category: 'Google Review Card' as const,
  },
  {
    id: 'digital-business-card',
    name: 'Digital Business Card',
    description: 'Share your contact info, social links, and portfolio with a single tap. Eco-friendly & modern.',
    price: 799,
    imageUrl: 'https://images.unsplash.com/photo-1586953208448-b95a79798f07?w=400&h=300&fit=crop',
    category: 'Digital Business Card' as const,
  },
  {
    id: 'qr-standee',
    name: 'QR Standee',
    description: 'Tabletop QR standee for restaurants, cafes, and shops. Customizable with your branding.',
    price: 1299,
    imageUrl: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=400&h=300&fit=crop',
    category: 'QR Standee' as const,
  },
]

export default function HomePage() {
  const [showTrackOrder, setShowTrackOrder] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)
  const [pendingProduct, setPendingProduct] = useState<string | null>(null)

  useEffect(() => {
    const productId = sessionStorage.getItem('pendingProductId')
    if (productId) {
      sessionStorage.removeItem('pendingProductId')
      setPendingProduct(productId)
      setShowCheckout(true)
    }
  }, [])

  const handleCheckoutClose = () => {
    setShowCheckout(false)
    setPendingProduct(null)
  }

  const handleCheckoutSuccess = () => {
    setShowCheckout(false)
    setPendingProduct(null)
  }

  const pendingProductData = pendingProduct ? products.find(p => p.id === pendingProduct) : null

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 pt-16 pb-20 px-4 sm:px-6 lg:px-8">
        {/* Hero Section */}
        <section className="mx-auto max-w-7xl py-16 sm:py-24 text-center">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 tracking-tight">
            Smart NFC Cards &amp; QR Standees
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-gray-600 max-w-3xl mx-auto">
            Transform how customers interact with your business. Tap to review, share contacts, pay, or follow — all with a single touch.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a href="/activate" className="btn-primary text-lg px-8 py-4">
              Activate Your Card
            </a>
            <a href="#products" className="btn-outline text-lg px-8 py-4">
              Shop Products
            </a>
          </div>
        </section>

        {/* Products Section */}
        <section id="products" className="mx-auto max-w-7xl py-16">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">Our Products</h2>
            <p className="mt-4 text-lg text-gray-600">Choose the perfect smart card for your business needs</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} onTrackOrder={() => setShowTrackOrder(true)} />
            ))}
          </div>
        </section>

        {/* Features Section */}
        <section className="mx-auto max-w-7xl py-16 bg-gray-50 rounded-2xl">
          <div className="px-6 py-12">
            <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">Why Choose TinyDabba?</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center p-6">
                <div className="w-16 h-16 mx-auto mb-4 bg-primary-100 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900">Instant Activation</h3>
                <p className="mt-2 text-gray-600">Activate your card in seconds. No technical skills required.</p>
              </div>
              <div className="text-center p-6">
                <div className="w-16 h-16 mx-auto mb-4 bg-primary-100 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900">Secure & Reliable</h3>
                <p className="mt-2 text-gray-600">Powered by Supabase with Google authentication for maximum security.</p>
              </div>
              <div className="text-center p-6">
                <div className="w-16 h-16 mx-auto mb-4 bg-primary-100 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900">Flexible Links</h3>
                <p className="mt-2 text-gray-600">Google Reviews, WhatsApp, UPI, Instagram, or any custom URL.</p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="mx-auto max-w-7xl py-16 text-center">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900">Ready to Get Started?</h2>
          <p className="mt-4 text-lg text-gray-600">Order your smart NFC card today and start engaging customers instantly.</p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a href="#products" className="btn-primary text-lg px-8 py-4">Shop Now</a>
            <a href="/activate" className="btn-outline text-lg px-8 py-4">Activate Card</a>
          </div>
        </section>
      </main>
      <Footer />

      {/* Track Order Modal */}
      {showTrackOrder && (
        <TrackOrderModal onClose={() => setShowTrackOrder(false)} />
      )}

      {/* Checkout Modal (for post-login redirect) */}
      {showCheckout && pendingProductData && (
        <CheckoutModal
          product={pendingProductData}
          onClose={handleCheckoutClose}
          onSuccess={handleCheckoutSuccess}
        />
      )}
    </div>
  )
}