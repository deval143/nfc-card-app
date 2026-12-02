'use client'

import Link from 'next/link'
import { useAuth } from '@/components/providers/AuthProvider'
import Image from 'next/image'
import { LogOut, CreditCard, Menu, X } from 'lucide-react'
import { useState } from 'react'

export function Header() {
  const { user, signInWithGoogle, signOut, loading } = useAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-sm border-b border-gray-100">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" aria-label="Main navigation">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2" aria-label="TinyDabba Home">
              <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-white" aria-hidden="true" />
              </div>
              <span className="text-xl font-bold text-gray-900">TinyDabba</span>
            </Link>

            <div className="hidden md:flex md:gap-6">
              <Link href="/" className="text-sm font-medium text-gray-700 hover:text-primary-600 transition-colors">
                Home
              </Link>
              <Link href="/#products" className="text-sm font-medium text-gray-700 hover:text-primary-600 transition-colors">
                Products
              </Link>
              <Link href="/activate" className="text-sm font-medium text-gray-700 hover:text-primary-600 transition-colors">
                Activate Card
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {loading ? (
              <div className="w-8 h-8 rounded-full bg-gray-200 animate-pulse" aria-hidden="true" />
            ) : user ? (
              <div className="flex items-center gap-3">
                <Link
                  href="/dashboard"
                  className="btn-secondary text-sm px-4 py-2"
                >
                  <CreditCard className="w-4 h-4 mr-2" aria-hidden="true" />
                  My Cards
                </Link>

                <div className="flex items-center gap-2 pl-3 border-l border-gray-200">
                  {user.user_metadata?.avatar_url ? (
                    <Image
                      src={user.user_metadata.avatar_url}
                      alt=""
                      width={32}
                      height={32}
                      className="rounded-full"
                    />
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center">
                      <span className="text-sm font-medium text-primary-700">
                        {user.email?.charAt(0).toUpperCase()}
                      </span>
                    </div>
                  )}
                  <span className="hidden sm:block text-sm text-gray-700 max-w-[150px] truncate">
                    {user.email}
                  </span>
                  <button
                    onClick={signOut}
                    className="text-sm text-gray-500 hover:text-gray-700 transition-colors flex items-center gap-1"
                  >
                    <LogOut className="w-4 h-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Logout</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Link href="/activate" className="btn-outline text-sm px-4 py-2 hidden sm:inline-flex">
                  Activate Card
                </Link>
                <button
                  onClick={() => signInWithGoogle()}
                  className="btn-primary text-sm px-4 py-2"
                >
                  Login with Google
                </button>
              </div>
            )}

            <button
              className="md:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div id="mobile-menu" className="md:hidden py-4 border-t border-gray-100">
            <div className="flex flex-col gap-3">
              <Link href="/" className="px-2 py-2 text-base font-medium text-gray-700 hover:text-primary-600">Home</Link>
              <Link href="/#products" className="px-2 py-2 text-base font-medium text-gray-700 hover:text-primary-600">Products</Link>
              <Link href="/activate" className="px-2 py-2 text-base font-medium text-gray-700 hover:text-primary-600">Activate Card</Link>
              {user ? (
                <>
                  <Link href="/dashboard" className="px-2 py-2 text-base font-medium text-primary-600">My Cards</Link>
                  <button onClick={signOut} className="px-2 py-2 text-left text-base font-medium text-gray-700 hover:text-primary-600">Logout</button>
                </>
              ) : (
                <button onClick={() => signInWithGoogle()} className="px-2 py-2 text-left text-base font-medium text-primary-600">Login with Google</button>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Banner for logged-in users who ordered */}
      {user && (
        <div className="bg-primary-50 border-b border-primary-100 px-4 py-2">
          <div className="mx-auto max-w-7xl text-center text-sm text-primary-800">
            Already ordered? Log in with the same Gmail used at checkout to activate your assigned card.
          </div>
        </div>
      )}
    </header>
  )
}