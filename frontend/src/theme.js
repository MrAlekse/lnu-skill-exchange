import { useEffect, useState } from 'react'

/* Theme choice: 'light', 'dark' or 'system'. Syncs <meta name="color-scheme">, .dark class, and cross-tab storage. */
const KEY = 'lnu_theme'
const TEXT_KEY = 'lnu_text'
const media = () => window.matchMedia('(prefers-color-scheme: dark)')

function apply(choice) {
  const dark = choice === 'dark' || (choice === 'system' && media().matches)
  document.documentElement.classList.toggle('dark', dark)
  const meta = document.querySelector('meta[name="color-scheme"]')
  if (meta) meta.content = choice === 'light' || choice === 'dark' ? choice : 'light dark'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#121212' : '#ffffff')
  return dark
}

const listeners = new Set()
let current = localStorage.getItem(KEY) || 'system'
let largeText = localStorage.getItem(TEXT_KEY) === 'large'

export function setTheme(choice) {
  current = choice
  try {
    if (choice === 'system') localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, choice)
  } catch { /* ignore storage errors */ }
  apply(choice)
  listeners.forEach((fn) => fn())
}

export function setLargeText(on) {
  largeText = on
  try {
    localStorage.setItem(TEXT_KEY, on ? 'large' : 'normal')
  } catch { /* ignore */ }
  document.documentElement.classList.toggle('text-large', on)
  listeners.forEach((fn) => fn())
}

export function useTheme() {
  const [, force] = useState(0)
  useEffect(() => {
    const fn = () => force((n) => n + 1)
    listeners.add(fn)
    const m = media()
    const onSystem = () => { if (current === 'system') { apply('system'); fn() } }
    const onStorage = (e) => {
      if (e.key === KEY) {
        current = e.newValue || 'system'
        apply(current)
        fn()
      }
    }
    m.addEventListener('change', onSystem)
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(fn)
      m.removeEventListener('change', onSystem)
      window.removeEventListener('storage', onStorage)
    }
  }, [])
  const isDark = document.documentElement.classList.contains('dark')
  const toggle = () => {
    const target = isDark ? 'light' : 'dark'
    const sys = media().matches ? 'dark' : 'light'
    setTheme(target === sys ? 'system' : target)
  }
  return { theme: current, isDark, setTheme, toggle, largeText, setLargeText }
}

apply(current)
