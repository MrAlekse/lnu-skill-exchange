import { useEffect } from 'react'
import {
  LayoutGrid, User, Compass, Sparkles, Users, Bell, MessageSquare,
  Settings, LogOut, X, ChevronRight, FileText, ShieldCheck, ArrowRightLeft,
} from 'lucide-react'
import { Avatar, Badge, LnuBrand } from './ui.jsx'

export const STUDENT_NAV = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { id: 'profile', label: 'My Profile', icon: User, chevron: true },
  { id: 'explore', label: 'Explore Skills', icon: Compass },
  { id: 'offer', label: 'My Skills', icon: Sparkles },
  { id: 'match', label: 'Find a Partner', icon: Users, chevron: true },
  { id: 'requests', label: 'Requests', icon: Bell, badge: 'requests' },
  { id: 'messages', label: 'Messages', icon: MessageSquare, badge: 'messages' },
]

export const ADMIN_NAV = [
  { id: 'admin-overview', label: 'Admin Dashboard', icon: LayoutGrid },
  { id: 'admin-users', label: 'Manage Users', icon: Users, chevron: true },
  { id: 'admin-requests', label: 'All Exchanges', icon: ArrowRightLeft },
]

function NavButton({ active, icon: Icon, label, badge, chevron, onClick, danger = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? 'page' : undefined}
      className={`group flex w-full items-center gap-3 rounded-full px-3 py-2 text-left text-[13.5px] transition ${
        active
          ? 'bg-[#eef2ff] font-semibold text-ink dark:bg-[#262626] dark:text-white'
          : danger
            ? 'font-medium text-ink/75 hover:bg-red-50 hover:text-red-600 dark:text-ink/75 dark:hover:bg-red-500/10 dark:hover:text-red-400'
            : 'font-medium text-ink/75 hover:bg-surface-alt hover:text-ink'
      }`}
    >
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
          danger
            ? 'bg-red-50 text-red-500 dark:bg-red-500/15 dark:text-red-400'
            : active
              ? 'bg-blue-100 text-blue-600 dark:bg-amber-500/20 dark:text-amber-400'
              : 'bg-blue-50/90 text-blue-500 group-hover:bg-blue-100 dark:bg-amber-500/10 dark:text-amber-500/90 dark:group-hover:bg-amber-500/20'
        }`}
      >
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {badge > 0 && <Badge n={badge} />}
      {chevron && !badge && (
        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink/35 transition group-hover:translate-x-0.5" aria-hidden />
      )}
    </button>
  )
}

function Links({ page, go, badges = {}, onLogout, after, isAdmin = false }) {
  const open = (id) => {
    go(id)
    after?.()
  }
  const primary = isAdmin ? ADMIN_NAV : STUDENT_NAV
  const settingsPage = isAdmin ? 'admin-settings' : 'settings'

  return (
    <nav className="flex-1 space-y-1 px-3 py-4" aria-label="Main navigation">
      {primary.map(({ id, label, icon, badge, chevron }) => (
        <NavButton
          key={id}
          active={page === id}
          icon={icon}
          label={label}
          badge={badge ? badges[badge] : 0}
          chevron={chevron}
          onClick={() => open(id)}
        />
      ))}

      {/* ADDITIONAL SETTINGS divider (matching LNU SIMS sidebar) */}
      <div className="flex items-center gap-2 px-3 pb-1 pt-5">
        <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink/40">
          Additional Settings
        </span>
        <span className="h-px flex-1 bg-line" />
      </div>

      <NavButton
        active={page === settingsPage}
        icon={Settings}
        label={isAdmin ? 'Creator Security' : 'Account Settings'}
        onClick={() => open(settingsPage)}
      />
      <NavButton
        active={page === 'terms'}
        icon={FileText}
        label="Terms & Conditions"
        onClick={() => open('terms')}
      />
      <NavButton
        active={false}
        icon={LogOut}
        label="Log out"
        danger
        onClick={() => {
          after?.()
          onLogout()
        }}
      />
    </nav>
  )
}

function UserFooter({ user, isAdmin, go, after }) {
  if (!user) return null
  return (
    <div className="border-t border-line p-3">
      <button
        type="button"
        onClick={() => {
          go(isAdmin ? 'admin-settings' : 'profile')
          after?.()
        }}
        className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-surface-alt"
      >
        {isAdmin ? (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400">
            <ShieldCheck className="h-5 w-5" aria-hidden />
          </span>
        ) : (
          <Avatar person={user} size="h-10 w-10" text="text-xs" />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{user.name}</p>
          <p className="truncate text-[11px] text-ink/50">
            {isAdmin ? 'Creator Admin' : `@${user.username}`}
          </p>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-ink/35" aria-hidden />
      </button>
    </div>
  )
}

export default function Sidebar(props) {
  return (
    <aside className="fixed bottom-0 left-0 top-16 z-20 hidden w-[256px] flex-col border-r border-line bg-sidebar lg:flex">
      <div className="flex flex-1 flex-col overflow-y-auto">
        <Links {...props} />
      </div>
      <UserFooter user={props.user} isAdmin={props.isAdmin} go={props.go} />
    </aside>
  )
}

/* Mobile slide-in navigation drawer */
export function MobileDrawer({ open, onClose, ...props }) {
  useEffect(() => {
    if (!open) return
    const key = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [open, onClose])

  return (
    <div className={`fixed inset-0 z-50 lg:hidden ${open ? '' : 'pointer-events-none'}`} aria-hidden={!open}>
      <div
        className={`absolute inset-0 bg-black/50 backdrop-blur-[2px] transition-opacity ${open ? 'opacity-100' : 'opacity-0'}`}
        onClick={onClose}
      />
      <aside
        className={`absolute inset-y-0 left-0 flex w-[82%] max-w-[290px] flex-col border-r border-line bg-sidebar shadow-2xl transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-line px-4">
          <LnuBrand size="sm" version="v2.0" />
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-ink/60 hover:bg-surface-alt"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-1 flex-col overflow-y-auto">
          <Links {...props} after={onClose} />
        </div>
        <UserFooter user={props.user} isAdmin={props.isAdmin} go={props.go} after={onClose} />
      </aside>
    </div>
  )
}

/* Mobile bottom quick-navigation bar */
const STUDENT_TABS = [
  { id: 'dashboard', label: 'Home', icon: LayoutGrid },
  { id: 'explore', label: 'Explore', icon: Compass },
  { id: 'match', label: 'Partners', icon: Users },
  { id: 'requests', label: 'Requests', icon: Bell, badge: 'requests' },
  { id: 'messages', label: 'Chats', icon: MessageSquare, badge: 'messages' },
]

const ADMIN_TABS = [
  { id: 'admin-overview', label: 'Overview', icon: LayoutGrid },
  { id: 'admin-users', label: 'Users', icon: Users },
  { id: 'admin-requests', label: 'Exchanges', icon: ArrowRightLeft },
  { id: 'admin-settings', label: 'Security', icon: Settings },
]

export function BottomNav({ page, go, badges = {}, isAdmin = false }) {
  const tabs = isAdmin ? ADMIN_TABS : STUDENT_TABS
  return (
    <nav
      aria-label="Quick links"
      className={`fixed inset-x-0 bottom-0 z-40 grid border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden ${
        isAdmin ? 'grid-cols-4' : 'grid-cols-5'
      }`}
    >
      {tabs.map(({ id, label, icon: Icon, badge }) => {
        const active = page === id
        return (
          <button
            type="button"
            key={id}
            onClick={() => go(id)}
            aria-current={active ? 'page' : undefined}
            className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${
              active ? 'text-link dark:text-amber-400' : 'text-ink/50'
            }`}
          >
            <span
              className={`rounded-full px-3.5 py-1 transition ${
                active ? 'bg-blue-50 dark:bg-amber-500/15' : ''
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden />
            </span>
            {label}
            {badge && badges[badge] > 0 && (
              <span className="absolute right-[22%] top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {badges[badge]}
              </span>
            )}
          </button>
        )
      })}
    </nav>
  )
}
