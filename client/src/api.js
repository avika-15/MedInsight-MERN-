/**
 * API client for the MedInsight MERN Express backend.
 *
 * Base URL strategy:
 *   - Local dev:   VITE_API_URL is empty → Vite proxy forwards /api/* to localhost:5000
 *   - Production:  VITE_API_URL = https://your-backend.onrender.com
 */

import axios from 'axios'

const BASE_URL = import.meta.env.VITE_API_URL ?? ''

const client = axios.create({
  baseURL: BASE_URL,
  timeout: 120000, // 2 min — covers cold start + model load + inference
})

// Retry on 503 (server warming up) up to 2 times with 5s delay
client.interceptors.response.use(
  (res) => res,
  async (error) => {
    const cfg = error.config
    if (error.response?.status === 503 && (cfg._retry503Count ?? 0) < 2) {
      cfg._retry503Count = (cfg._retry503Count ?? 0) + 1
      await new Promise((r) => setTimeout(r, 5000))
      return client(cfg)
    }
    return Promise.reject(error)
  }
)

/** GET /api/health */
export async function fetchHealth() {
  const res = await client.get('/api/health')
  return res.data
}

/** GET /api/model-info */
export async function fetchModelInfo() {
  const res = await client.get('/api/model-info')
  return res.data
}

/**
 * POST /api/predict
 * @param {File} imageFile  PNG or JPEG file object
 */
export async function predictImage(imageFile) {
  const formData = new FormData()
  formData.append('file', imageFile)
  const res = await client.post('/api/predict', formData)
  return res.data
}

/**
 * GET /api/history
 * @param {{ limit?: number, page?: number }} params
 */
export async function fetchHistory(params = {}) {
  const res = await client.get('/api/history', { params })
  return res.data
}

/**
 * DELETE /api/history/:id
 */
export async function deletePrediction(id) {
  const res = await client.delete(`/api/history/${id}`)
  return res.data
}

/**
 * DELETE /api/history  (clear all)
 */
export async function clearHistory() {
  const res = await client.delete('/api/history')
  return res.data
}
