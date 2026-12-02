import Link from 'next/link'

export function Footer() {
  return (
    <footer className="bg-gray-50 border-t border-gray-100 mt-auto">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <Link href="/" className="flex items-center gap-2" aria-label="TinyDabba Home">
              <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center">
                <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
              </div>
              <span className="text-xl font-bold text-gray-900">TinyDabba</span>
            </Link>
            <p className="mt-4 text-sm text-gray-600 max-w-xs">
              Smart NFC cards and QR standees for businesses. Get more reviews, share contacts, and accept payments with a tap.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Products</h3>
            <ul className="mt-4 space-y-3">
              <li><Link href="/#products" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Google Review Cards</Link></li>
              <li><Link href="/#products" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Digital Business Cards</Link></li>
              <li><Link href="/#products" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">QR Standees</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Support</h3>
            <ul className="mt-4 space-y-3">
              <li><Link href="/activate" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Activate Card</Link></li>
              <li><a href="#" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Track Order</a></li>
              <li><a href="#" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Contact Us</a></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider">Legal</h3>
            <ul className="mt-4 space-y-3">
              <li><a href="#" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Terms of Service</a></li>
              <li><a href="#" className="text-sm text-gray-600 hover:text-primary-600 transition-colors">Refund Policy</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-gray-200 text-center text-sm text-gray-500">
          <p>&copy; {new Date().getFullYear()} TinyDabba. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}