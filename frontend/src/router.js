import { useEffect, useState } from 'react'

export const PAGES = [
  'dashboard', 'explore', 'offer', 'match', 'requests', 'messages',
  'profile', 'student', 'settings', 'terms',
  'admin-overview', 'admin-users', 'admin-requests', 'admin-settings',
]

export function parseHash(hash = window.location.hash) {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?')
  const page = PAGES.includes(path) ? path : 'dashboard'
  return { page, params: Object.fromEntries(new URLSearchParams(query)) }
}

export function toHash(page, params = {}) {
  const clean = Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v != null))
  const qs = new URLSearchParams(clean).toString()
  return `#/${page}${qs ? `?${qs}` : ''}`
}

export function navigate(page, params = {}, { replace = false } = {}) {
  const next = toHash(page, params)
  if (next === window.location.hash) return
  if (replace) {
    history.replaceState(null, '', next)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  } else {
    window.location.hash = next
  }
}

export function useRoute() {
  const [route, setRoute] = useState(parseHash)
  useEffect(() => {
    const onChange = () => setRoute(parseHash())
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
