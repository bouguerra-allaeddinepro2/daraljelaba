import { useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from './lib/router'
import Header from './components/Header'
import Footer from './components/Footer'
import CatalogPage from './pages/CatalogPage'
import ProductPage from './pages/ProductPage'
import ThankYouPage from './pages/ThankYouPage'
import AdminMediaPage from './pages/AdminMediaPage'
import { trackPageView } from './lib/metaPixel'

function RouteTracker() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
    document.documentElement.scrollTop = 0
    document.body.scrollTop = 0
    trackPageView()
  }, [pathname])
  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <RouteTracker />
      <div className="min-h-screen flex flex-col bg-[#faf8f5] text-[#111827]">
        <Header />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<CatalogPage />} />
            <Route path="/product/:ref" element={<ProductPage />} />
            <Route path="/thank-you" element={<ThankYouPage />} />
            <Route path="/admin-media" element={<AdminMediaPage />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  )
}
