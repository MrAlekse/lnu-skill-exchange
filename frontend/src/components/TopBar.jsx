import { useState } from 'react'
import { Search, Bell, Menu, Moon, Sun, ShieldCheck } from 'lucide-react'
import { LnuBrand } from './ui.jsx'
import { useTheme } from '../theme.js'

export default function TopBar({ user, unread = 0, go, onSearch, onMenu, isAdmin = false }) {
  const [q, setQ] = useState('')
  const { isDark, toggle } = useTheme()

  const circleBtn =
    'relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-white transition hover:bg-zinc-700 dark:bg-[#2a2a2a] dark:text-zinc-200 dark:hover:bg-[#383838]'

  return (
    <header className="fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface px-3 sm:px-5">
      {/* Left: Mobile Menu + LNU Brand Logo */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onMenu}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-ink/75 transition hover:bg-surface-alt lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => go(isAdmin ? 'admin-overview' : 'dashboard')}
          className="flex items-center rounded-lg text-left focus-visible:outline-none"
        >
          <LnuBrand size="sm" version="v2.0" />
        </button>
        {isAdmin && (
          <span className="hidden items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 sm:inline-flex dark:bg-amber-500/15 dark:text-amber-400">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden /> Creator Admin
          </span>
        )}
      </div>

      {/* Center/Right: Search + Notification Bell + Theme Toggle */}
      <div className="flex items-center gap-2.5">
        {!isAdmin && (
          <form
            role="search"
            className="relative hidden w-56 md:block lg:w-72"
            onSubmit={(e) => {
              e.preventDefault()
              onSearch?.(q.trim())
            }}
          >
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" aria-hidden />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search skills or students"
              type="search"
              placeholder="Search skills or classmates..."
              className="h-9 w-full rounded-full border border-line bg-surface-alt pl-9 pr-4 text-xs text-ink outline-none transition placeholder:text-ink/45 focus:border-brand-500 focus:bg-surface focus:ring-2 focus:ring-brand-500/15"
            />
          </form>
        )}

        {!isAdmin && (
          <button
            type="button"
            onClick={() => go('requests')}
            className={circleBtn}
            aria-label={`Notifications, ${unread} unread`}
            title="Notifications & Requests"
          >
            <Bell className="h-4 w-4" aria-hidden />
            {unread > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-surface">
                {unread}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={toggle}
          className={circleBtn}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Light mode' : 'Dark mode'}
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4" />}
        </button>
      </div>
    </header>
  )
}
