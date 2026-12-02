import React, { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { fetchHistory, deletePrediction, clearHistory } from '../api.js'

const CLASS_COLORS = {
  COVID:            'text-red-400 bg-red-900/30 border-red-700/50',
  Normal:           'text-green-400 bg-green-900/30 border-green-700/50',
  Viral_Pneumonia:  'text-yellow-400 bg-yellow-900/30 border-yellow-700/50',
}

const CLASS_ICONS = { COVID: '🦠', Normal: '✅', Viral_Pneumonia: '🫁' }

function formatDate(iso) {
  return new Date(iso).toLocaleString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export default function HistoryPage() {
  const [items, setItems]       = useState([])
  const [total, setTotal]       = useState(0)
  const [page, setPage]         = useState(1)
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState(null)
  const [clearing, setClearing] = useState(false)
  const LIMIT = 10

  const load = useCallback(async (p = 1) => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchHistory({ limit: LIMIT, page: p })
      setItems(data.items)
      setTotal(data.total)
      setPage(p)
    } catch (err) {
      setError(err.response?.data?.error || err.message || 'Failed to load history.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load(1) }, [load])

  const handleDelete = async (id) => {
    try {
      await deletePrediction(id)
      setItems(prev => prev.filter(i => i._id !== id))
      setTotal(prev => prev - 1)
    } catch (err) {
      alert('Delete failed: ' + (err.response?.data?.error || err.message))
    }
  }

  const handleClearAll = async () => {
    if (!window.confirm('Clear all prediction history? This cannot be undone.')) return
    setClearing(true)
    try {
      await clearHistory()
      setItems([])
      setTotal(0)
      setPage(1)
    } catch (err) {
      alert('Clear failed: ' + (err.response?.data?.error || err.message))
    } finally {
      setClearing(false)
    }
  }

  const totalPages = Math.ceil(total / LIMIT)

  return (
    <div className="min-h-screen pt-24 pb-16 px-4 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-white">Prediction History</h1>
          <p className="text-slate-400 mt-1">
            {total} record{total !== 1 ? 's' : ''} stored in MongoDB
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/" className="btn-secondary text-sm">← Back</Link>
          {total > 0 && (
            <button onClick={handleClearAll} disabled={clearing} className="btn-danger text-sm">
              {clearing ? 'Clearing…' : 'Clear All'}
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 mb-6 bg-red-900/30 border border-red-700/50 rounded-xl text-red-300 text-sm">
          {error}
          {error.includes('MongoDB') || error.includes('connect') ? (
            <p className="mt-1 text-red-400/70 text-xs">
              Tip: Make sure MongoDB is running and MONGODB_URI is set in server/.env
            </p>
          ) : null}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="text-center py-16 text-slate-500">
          <svg className="w-8 h-8 animate-spin mx-auto mb-3" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          Loading…
        </div>
      )}

      {/* Empty */}
      {!loading && !error && items.length === 0 && (
        <div className="card text-center py-16 text-slate-500">
          <div className="text-4xl mb-3">📂</div>
          <p className="text-lg">No predictions yet.</p>
          <p className="text-sm mt-1">Upload a chest X-ray on the home page to get started.</p>
          <Link to="/" className="btn-primary inline-block mt-6 text-sm">Analyze an X-Ray →</Link>
        </div>
      )}

      {/* Table */}
      {!loading && items.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-xl border border-slate-800">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-800/60 text-left">
                  <th className="px-4 py-3 text-slate-300">Result</th>
                  <th className="px-4 py-3 text-slate-300">Confidence</th>
                  <th className="px-4 py-3 text-slate-300">Model</th>
                  <th className="px-4 py-3 text-slate-300">File</th>
                  <th className="px-4 py-3 text-slate-300">Date</th>
                  <th className="px-4 py-3 text-slate-300"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const colorClass = CLASS_COLORS[item.predicted_class] || 'text-slate-300 bg-slate-800 border-slate-700'
                  return (
                    <tr key={item._id} className="border-t border-slate-800 hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${colorClass}`}>
                          <span>{CLASS_ICONS[item.predicted_class] || '•'}</span>
                          {item.predicted_class.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full bg-blue-500"
                              style={{ width: `${(item.confidence * 100).toFixed(0)}%` }}
                            />
                          </div>
                          <span className="font-mono text-slate-300 text-xs">
                            {(item.confidence * 100).toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-blue-300 text-xs">{item.model_architecture}</td>
                      <td className="px-4 py-3 text-slate-400 text-xs max-w-[120px] truncate" title={item.filename}>
                        {item.filename}
                      </td>
                      <td className="px-4 py-3 text-slate-500 text-xs whitespace-nowrap">
                        {formatDate(item.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleDelete(item._id)}
                          className="text-slate-600 hover:text-red-400 transition-colors text-xs"
                          title="Delete this record"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                onClick={() => load(page - 1)}
                disabled={page <= 1}
                className="btn-secondary text-sm py-1.5 px-3 disabled:opacity-40"
              >
                ← Prev
              </button>
              <span className="text-slate-400 text-sm">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => load(page + 1)}
                disabled={page >= totalPages}
                className="btn-secondary text-sm py-1.5 px-3 disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
