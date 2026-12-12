import { useEffect, useId, useRef } from 'react'
import {
  Code2, Palette, Globe, Briefcase, Play, BookOpen, Heart, MoreHorizontal,
  ArrowRightLeft, MessageSquare, Check, X, Bell, Loader2,
} from 'lucide-react'

export const CATEGORY_STYLE = {
  Programming: { icon: Code2, tile: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400', color: 'text-blue-500' },
  Design: { icon: Palette, tile: 'bg-fuchsia-50 text-fuchsia-600 dark:bg-fuchsia-500/15 dark:text-fuchsia-400', color: 'text-fuchsia-500' },
  Languages: { icon: Globe, tile: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400', color: 'text-sky-500' },
  Business: { icon: Briefcase, tile: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400', color: 'text-amber-500' },
  Multimedia: { icon: Play, tile: 'bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400', color: 'text-violet-500' },
  Academic: { icon: BookOpen, tile: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400', color: 'text-indigo-500' },
  'Life Skills': { icon: Heart, tile: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400', color: 'text-rose-500' },
  Others: { icon: MoreHorizontal, tile: 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300', color: 'text-slate-400' },
}

export const ACTIVITY_ICON = {
  exchange: { icon: ArrowRightLeft, cls: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400' },
  message: { icon: MessageSquare, cls: 'bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400' },
  check: { icon: Check, cls: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400' },
  x: { icon: X, cls: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400' },
  bell: { icon: Bell, cls: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400' },
}

export const STATUS = {
  pending: { label: 'Waiting for reply', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' },
  accepted: { label: 'Accepted', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
  rejected: { label: 'Declined', cls: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' },
  cancelled: { label: 'Cancelled', cls: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-700/60 dark:text-zinc-300' },
}

/* LNU SIMS-inspired geometric academic emblem + brand wordmark */
export function LnuBrand({ size = 'sm', subtitle = false, version = '' }) {
  const large = size === 'lg'
  return (
    <div className={`inline-flex items-center ${large ? 'gap-3' : 'gap-2.5'}`}>
      <svg
        viewBox="0 0 44 44"
        className={large ? 'h-11 w-11 shrink-0' : 'h-7 w-7 shrink-0'}
        fill="none"
        aria-hidden
      >
        <defs>
          <linearGradient id="lnu-v-grad" x1="4" y1="6" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="55%" stopColor="#2563eb" />
            <stop offset="100%" stopColor="#1e3a8a" />
          </linearGradient>
        </defs>
        <path d="M22 4 36 10.5 22 17 8 10.5 22 4Z" fill="#60a5fa" />
        <path d="M12.5 15.5 22 20l9.5-4.5L22 39.5 12.5 15.5Z" fill="url(#lnu-v-grad)" />
        <path d="M5 13l7 3.5L20 35 5 13Z" fill="#38bdf8" opacity="0.9" />
        <path d="M39 13l-7 3.5L24 35 39 13Z" fill="#1d4ed8" opacity="0.9" />
      </svg>
      <div className="leading-none">
        <div className="flex items-baseline gap-1.5">
          <span className={`font-extrabold tracking-tight text-ink ${large ? 'text-[30px]' : 'text-[17px]'}`}>
            LNU
          </span>
          <span
            className={`bg-gradient-to-r from-[#2563eb] via-[#3b82f6] to-[#60a5fa] bg-clip-text font-medium tracking-tight text-transparent ${
              large ? 'text-[28px]' : 'text-[17px]'
            }`}
          >
            SWAP
          </span>
          {version && (
            <span className="ml-1 text-[11px] font-medium text-ink/45">{version}</span>
          )}
        </div>
        {subtitle && (
          <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.22em] text-ink/55">
            STUDENT SKILL EXCHANGE SYSTEM
          </p>
        )}
      </div>
    </div>
  )
}

const TONES = ['bg-blue-600', 'bg-indigo-600', 'bg-teal-600', 'bg-amber-600', 'bg-rose-600']

export function Avatar({ person, size = 'h-16 w-16', dot = false, text = 'text-lg' }) {
  const name = person?.name || '?'
  const initials = name.split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase()
  const tone = TONES[[...name].reduce((n, ch) => n + ch.charCodeAt(0), 0) % TONES.length]
  return (
    <div className={`relative shrink-0 ${size}`}>
      {person?.avatar
        ? <img src={person.avatar} alt="" className="h-full w-full rounded-full object-cover ring-2 ring-surface" />
        : <div className={`flex h-full w-full items-center justify-center rounded-full font-semibold text-white ${text} ${tone}`} aria-hidden>{initials}</div>}
      {dot && person?.online && (
        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-surface bg-emerald-500" title="Online now" />
      )}
    </div>
  )
}

export function Badge({ n }) {
  if (!n) return null
  return (
    <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[11px] font-semibold text-white">
      {n}
    </span>
  )
}

export function PageTitle({ title, hint, action }) {
  return (
    <div data-enter className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-[28px]">{title}</h1>
        {hint && <p className="mt-1 max-w-2xl text-sm text-ink/60">{hint}</p>}
      </div>
      {action}
    </div>
  )
}

export function Empty({ icon: Icon, title, children, action }) {
  return (
    <div className="card flex flex-col items-center p-8 text-center">
      {Icon && (
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-link dark:bg-white/5 dark:text-amber-400">
          <Icon className="h-6 w-6" aria-hidden />
        </span>
      )}
      {title && <p className="font-semibold">{title}</p>}
      <div className="mt-1 max-w-sm text-sm text-ink/60">{children}</div>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export const Spinner = ({ label = 'Loading...' }) => (
  <div className="flex items-center justify-center gap-2 p-10 text-sm text-ink/60" role="status">
    <Loader2 className="h-5 w-5 animate-spin text-link" aria-hidden /> {label}
  </div>
)

/* Native <dialog> modal with showModal(), Esc/backdrop dismissal & scroll containment (Modern Web Guidance) */
export function Modal({ title, onClose, children, wide = false }) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dlg = dialogRef.current
    if (!dlg) return
    if (!dlg.open) dlg.showModal()

    const handleCancel = (e) => {
      e.preventDefault()
      onClose()
    }
    const handleClose = () => onClose()
    dlg.addEventListener('cancel', handleCancel)
    dlg.addEventListener('close', handleClose)

    /* Light-dismiss fallback for browsers without native closedby="any" (e.g. Safari) */
    let pressedOutside = false
    const outside = (e) => {
      const r = dlg.getBoundingClientRect()
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom
    }
    const onDown = (e) => { pressedOutside = outside(e) }
    const onUp = (e) => { if (pressedOutside && outside(e)) onClose() }
    dlg.addEventListener('pointerdown', onDown)
    dlg.addEventListener('pointerup', onUp)

    return () => {
      dlg.removeEventListener('cancel', handleCancel)
      dlg.removeEventListener('close', handleClose)
      dlg.removeEventListener('pointerdown', onDown)
      dlg.removeEventListener('pointerup', onUp)
      if (dlg.open) dlg.close()
    }
  }, [onClose])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' })}
      className={`app-dialog m-auto w-[calc(100%-1.5rem)] rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl ${
        wide ? 'max-w-2xl' : 'max-w-md'
      }`}
    >
      <div className="max-h-[88vh] overflow-y-auto p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h1 id={titleId} className="text-xl font-bold tracking-tight">{title}</h1>
          <button
            type="button"
            onClick={onClose}
            className="-m-1 rounded-lg p-1.5 text-ink/60 transition hover:bg-surface-alt hover:text-ink"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export function ConfirmDialog({ title, message, confirmLabel = 'Yes', cancelLabel = 'No, go back', danger, onConfirm, onCancel }) {
  return (
    <Modal title={title} onClose={onCancel}>
      <p className="text-[14.5px] leading-relaxed text-ink/75">{message}</p>
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" className="btn-ghost" onClick={onCancel} autoFocus={danger}>{cancelLabel}</button>
        <button type="button" className={danger ? 'btn-danger' : 'btn'} onClick={onConfirm} autoFocus={!danger}>{confirmLabel}</button>
      </div>
    </Modal>
  )
}

export function PersonLink({ person, go, className = '' }) {
  return (
    <button
      onClick={() => go('student', { id: person.id })}
      className={`text-left font-semibold hover:text-link hover:underline ${className}`}
    >
      {person.name}
    </button>
  )
}
