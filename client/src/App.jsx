import React, { useState, useEffect } from 'react'
import { Routes, Route, Link, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Hero from './components/Hero.jsx'
import UploadSection from './components/UploadSection.jsx'
import ResultSection from './components/ResultSection.jsx'
import ModelDashboard from './components/ModelDashboard.jsx'
import AboutSection from './components/AboutSection.jsx'
import Disclaimer from './components/Disclaimer.jsx'
import HistoryPage from './components/HistoryPage.jsx'
import { fetchHealth, fetchModelInfo } from './api.js'

function HomePage({ prediction, setPrediction, uploadedFile, setUploadedFile, modelInfo, backendStatus }) {
  return (
    <main>
      <Hero />
      <section id="analyze" className="py-16 px-4 max-w-5xl mx-auto">
        <UploadSection
          onPrediction={setPrediction}
          onFileSelected={setUploadedFile}
          backendStatus={backendStatus}
        />
        {prediction && (
          <ResultSection
            prediction={prediction}
            uploadedFile={uploadedFile}
          />
        )}
      </section>
      <section id="model">
        <ModelDashboard modelInfo={modelInfo} />
      </section>
      <section id="about">
        <AboutSection />
      </section>
      <Disclaimer />
    </main>
  )
}

export default function App() {
  const [prediction, setPrediction]       = useState(null)
  const [modelInfo, setModelInfo]         = useState(null)
  const [uploadedFile, setUploadedFile]   = useState(null)
  const [backendStatus, setBackendStatus] = useState('checking')
  // 'checking' | 'ready' | 'loading' | 'offline'

  useEffect(() => {
    let cancelled = false

    async function checkBackend() {
      try {
        const health = await fetchHealth()
        if (cancelled) return
        if (health.model_loaded) {
          setBackendStatus('ready')
          try {
            const info = await fetchModelInfo()
            if (!cancelled) setModelInfo(info)
          } catch (_) {}
        } else {
          setBackendStatus('loading')
          setTimeout(checkBackend, 8000)
        }
      } catch {
        if (!cancelled) setBackendStatus('offline')
      }
    }

    checkBackend()
    return () => { cancelled = true }
  }, [])

  return (
    <div className="min-h-screen bg-slate-950">
      <Navbar />

      {/* Status banners */}
      {backendStatus === 'loading' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50
                        bg-amber-900/90 border border-amber-700 text-amber-200
                        rounded-xl px-5 py-3 text-sm flex items-center gap-3 shadow-xl">
          <svg className="w-4 h-4 animate-spin flex-shrink-0" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          Backend warming up — model loading. Please wait…
        </div>
      )}
      {backendStatus === 'offline' && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50
                        bg-red-900/90 border border-red-700 text-red-200
                        rounded-xl px-5 py-3 text-sm shadow-xl">
          ⚠ Backend offline or unreachable. Check deployment status.
        </div>
      )}

      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              prediction={prediction}
              setPrediction={setPrediction}
              uploadedFile={uploadedFile}
              setUploadedFile={setUploadedFile}
              modelInfo={modelInfo}
              backendStatus={backendStatus}
            />
          }
        />
        <Route path="/history" element={<HistoryPage />} />
      </Routes>

      <footer className="border-t border-slate-800 py-6 text-center text-slate-500 text-sm">
        MedInsight © {new Date().getFullYear()} — Educational Research Prototype
        <span className="mx-2">·</span>
        <Link to="/history" className="hover:text-slate-300 transition-colors">Prediction History</Link>
      </footer>
    </div>
  )
}
