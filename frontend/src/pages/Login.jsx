import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  ArrowLeft, Check, Eye, EyeOff, GraduationCap, KeyRound,
  Moon, ShieldCheck, Sparkles, Sun, UserPlus, X,
} from 'lucide-react'
import { api, setRole, setToken } from '../api.js'
import NetworkBackground from '../components/NetworkBackground.jsx'
import { LnuBrand, Modal } from '../components/ui.jsx'
import { gsap, reducedMotion } from '../motion.jsx'
import { useTheme } from '../theme.js'
import TermsText from './Terms.jsx'

function Field({ label, hint, children, id }) {
  return (
    <div className="auth-field">
      <label htmlFor={id} className="label text-xs font-semibold uppercase tracking-wide text-ink/70">{label}</label>
      {children}
      {hint && <p className="help">{hint}</p>}
    </div>
  )
}

function PasswordField({ id, label, value, onChange, autoComplete, hint, status, placeholder }) {
  const [show, setShow] = useState(false)
  return (
    <Field id={id} label={label} hint={hint}>
      <div className="relative">
        <input
          id={id}
          className={`input pr-11 ${status === 'bad' ? '!border-red-400' : status === 'good' ? '!border-emerald-500' : ''}`}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required
        />
        <button
          type="button"
          onClick={() => setShow(!show)}
          aria-pressed={show}
          aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink/55 transition hover:text-link"
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </Field>
  )
}

const EMPTY_STUDENT = { name: '', username: '', email: '', course: '', year: '', password: '', confirm_password: '' }
const EMPTY_ADMIN = { username: '', password: '', creator_key: '' }
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Irregular']

/* Left Royal Blue Showcase Panel — faithful to LNU SIMS login card with interactive hover sheen */
function BluePanel({ view }) {
  const panelRef = useRef(null)
  const [spot, setSpot] = useState({ x: 50, y: 50, active: false })

  const handleMove = (e) => {
    const r = panelRef.current?.getBoundingClientRect()
    if (!r) return
    setSpot({
      x: ((e.clientX - r.left) / r.width) * 100,
      y: ((e.clientY - r.top) / r.height) * 100,
      active: true,
    })
  }

  return (
    <div
      ref={panelRef}
      onPointerMove={handleMove}
      onPointerLeave={() => setSpot((s) => ({ ...s, active: false }))}
      className="relative hidden overflow-hidden p-8 text-white md:flex md:flex-col md:justify-between"
      style={{
        background: 'linear-gradient(140deg, #000080 0%, #0004bf 46%, #0b16f5 100%)',
      }}
    >
      {/* Interactive pointer-reactive light sheen */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: spot.active ? 1 : 0.45,
          background: `radial-gradient(360px circle at ${spot.x}% ${spot.y}%, rgba(96, 165, 250, 0.32), transparent 70%)`,
        }}
        aria-hidden
      />

      {/* Subtle architectural line watermark echoing the LNU building */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-bottom opacity-[0.14] mix-blend-screen"
        style={{ backgroundImage: 'url(/img/lnu-building-bg.png)', filter: 'invert(1)' }}
        aria-hidden
      />

      {/* Subtle corner badge */}
      <div className="relative z-10 flex items-center gap-2 text-xs font-medium tracking-wide text-blue-100/80">
        <span className="h-2 w-2 rounded-full bg-sky-300 shadow-[0_0_8px_#7dd3fc]" />
        Leyte Normal University
      </div>

      {/* Minimal, clean focal content */}
      <div className="relative z-10 my-auto py-8">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-blue-100 backdrop-blur-sm">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden />
          {view === 'admin-login' ? 'Creator-Only Console' : 'Campus Peer Learning'}
        </p>
        <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white">
          {view === 'admin-login'
            ? 'System Creator Administration.'
            : 'Share what you know. Learn what you need.'}
        </h2>
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-blue-100/80">
          {view === 'admin-login'
            ? 'Exclusive single-administrator portal reserved strictly for the SkillSync creator.'
            : 'Connect with LNU classmates, trade skills for free, and grow together across every college.'}
        </p>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-white/15 pt-4 text-[11px] text-blue-100/70">
        <span>Tacloban City, Leyte</span>
        <span>SkillSync</span>
      </div>
    </div>
  )
}

const isAdminHash = () => /^#\/?(admin-login|creator-login)\b/i.test(window.location.hash)

export default function Login({ onLogin }) {
  // views: 'choose' | 'student-login' | 'student-signup' | 'admin-login' (hidden)
  const [view, setView] = useState(() => (isAdminHash() ? 'admin-login' : 'choose'))
  const [form, setForm] = useState(EMPTY_STUDENT)
  const [adminForm, setAdminForm] = useState(EMPTY_ADMIN)
  const [agree, setAgree] = useState(false)
  const [showTerms, setShowTerms] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { isDark, toggle } = useTheme()
  const rootRef = useRef(null)
  const cardRef = useRef(null)
  const secretClicks = useRef({ count: 0, timer: null })

  useEffect(() => {
    const onHash = () => {
      if (isAdminHash()) {
        setView('admin-login')
        setError('')
      }
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const handleBrandClick = () => {
    const s = secretClicks.current
    clearTimeout(s.timer)
    s.count += 1
    if (s.count >= 5) {
      s.count = 0
      setView('admin-login')
      setError('')
      return
    }
    s.timer = setTimeout(() => { s.count = 0 }, 2000)
  }

  const setField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const setAdminField = (k) => (e) => setAdminForm((f) => ({ ...f, [k]: e.target.value }))

  const isSignup = view === 'student-signup'
  const typedConfirm = isSignup && form.confirm_password.length > 0
  const matches = typedConfirm && form.password === form.confirm_password

  useLayoutEffect(() => {
    if (reducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from(cardRef.current, { y: 26, opacity: 0, duration: 0.65, ease: 'power3.out', clearProps: 'transform,opacity' })
    }, rootRef)
    return () => ctx.revert()
  }, [])

  useLayoutEffect(() => {
    if (reducedMotion()) return
    const ctx = gsap.context(() => {
      gsap.from('.auth-field, .auth-submit', { y: 10, opacity: 0, duration: 0.35, stagger: 0.035, ease: 'power2.out', clearProps: 'transform,opacity' })
    }, cardRef)
    return () => ctx.revert()
  }, [view])

  const fail = (msg) => {
    setError(msg)
    if (!reducedMotion() && cardRef.current) {
      gsap.fromTo(cardRef.current, { x: -8 }, { x: 0, duration: 0.5, ease: 'elastic.out(1, 0.35)' })
    }
  }

  const switchView = (next) => {
    setView(next)
    setError('')
  }

  async function submitStudent(e) {
    e.preventDefault()
    setError('')
    if (isSignup) {
      if (!form.name.trim()) return fail('Please enter your full name.')
      if (!form.email.includes('@')) return fail('Please enter a valid email address.')
      if (form.password.length < 6) return fail('Your password needs at least 6 characters.')
      if (form.password !== form.confirm_password) return fail('The two passwords do not match.')
      if (!agree) return fail('Please accept the Terms and Conditions to continue.')
    } else if (!form.username.trim() || !form.password) {
      return fail('Please enter your username and password.')
    }

    setBusy(true)
    try {
      const body = isSignup
        ? { ...form, accept_terms: agree }
        : { username: form.username, password: form.password }
      const data = await api(`/auth/${isSignup ? 'register' : 'login'}`, { method: 'POST', body })
      setToken(data.token)
      setRole('student')
      onLogin('student')
    } catch (err) {
      fail(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function submitAdmin(e) {
    e.preventDefault()
    setError('')
    if (!adminForm.username.trim() || !adminForm.password || !adminForm.creator_key.trim()) {
      return fail('Enter your Creator Admin username, password, and Creator Access Key.')
    }
    setBusy(true)
    try {
      const data = await api('/auth/admin/login', { method: 'POST', body: adminForm })
      setToken(data.token)
      setRole('admin')
      onLogin('admin')
    } catch (err) {
      fail(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div ref={rootRef} className="relative flex min-h-screen flex-col justify-between px-4 py-6 sm:px-6">
      {/* Interactive LNU Building Architectural Background */}
      <NetworkBackground />

      {/* Top spacer for vertical centering */}
      <div className="h-4" aria-hidden />

      {/* Centered Split Login Card (matching LNU SIMS login design) */}
      <main className="relative z-10 mx-auto w-full max-w-[900px]">
        <div
          ref={cardRef}
          className="grid overflow-hidden rounded-[26px] border border-line/90 bg-surface shadow-login md:min-h-[520px] md:grid-cols-2"
        >
          {/* Left vibrant royal blue panel */}
          <BluePanel view={view} />

          {/* Right auth panel */}
          <div className="flex flex-col justify-between bg-surface p-6 sm:p-9 dark:bg-[#202020]">
            {/* Brand Logo Header (5 rapid clicks opens hidden Creator Admin login) */}
            <div className="flex flex-col items-center text-center">
              <div onClick={handleBrandClick} className="cursor-default select-none">
                <LnuBrand size="lg" subtitle />
              </div>
            </div>

            {/* Body Content based on active view */}
            <div className="my-6 flex-1 flex flex-col justify-center">
              {view === 'choose' && (
                <div className="mx-auto w-full max-w-[330px] text-center">
                  <h1 className="auth-field text-2xl font-bold tracking-tight text-ink">Welcome Back!</h1>
                  <p className="auth-field mt-1 text-sm text-ink/55">
                    Login to manage your SkillSync account
                  </p>

                  <div className="mt-7 space-y-3">
                    <button
                      type="button"
                      onClick={() => switchView('student-login')}
                      className="auth-field group flex w-full items-center justify-center gap-2.5 rounded-full border border-line bg-surface px-5 py-3.5 text-sm font-semibold text-ink transition hover:border-brand-500 hover:bg-brand-50/70 dark:bg-[#2a2a2a] dark:hover:bg-[#323232]"
                    >
                      <GraduationCap className="h-5 w-5 text-blue-600 transition group-hover:scale-105 dark:text-blue-400" aria-hidden />
                      Login as Student
                    </button>

                    <button
                      type="button"
                      onClick={() => switchView('student-signup')}
                      className="auth-field group flex w-full items-center justify-center gap-2.5 rounded-full border border-line bg-surface px-5 py-3.5 text-sm font-semibold text-ink transition hover:border-brand-500 hover:bg-brand-50/70 dark:bg-[#2a2a2a] dark:hover:bg-[#323232]"
                    >
                      <UserPlus className="h-5 w-5 text-blue-600 transition group-hover:scale-105 dark:text-blue-400" aria-hidden />
                      Sign up as Student
                    </button>
                  </div>
                </div>
              )}

              {(view === 'student-login' || view === 'student-signup') && (
                <form onSubmit={submitStudent} className="mx-auto w-full max-w-[350px] space-y-3.5" noValidate>
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => switchView('choose')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-ink/60 transition hover:text-link"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Back
                    </button>
                    <div className="inline-flex rounded-full bg-surface-alt p-0.5 text-xs font-semibold border border-line" role="tablist">
                      {[['student-login', 'Log in'], ['student-signup', 'Sign up']].map(([id, lbl]) => (
                        <button
                          key={id}
                          type="button"
                          role="tab"
                          aria-selected={view === id}
                          onClick={() => switchView(id)}
                          className={`rounded-full px-3.5 py-1.5 transition ${
                            view === id ? 'bg-brand text-white shadow-sm' : 'text-ink/60 hover:text-ink'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h1 className="text-xl font-bold text-ink">
                      {isSignup ? 'Create Student Account' : 'Student Login'}
                    </h1>
                    <p className="text-xs text-ink/55">
                      {isSignup ? 'Fill in your details and accept the Terms & Conditions.' : 'Enter your SkillSync credentials.'}
                    </p>
                  </div>

                  {isSignup && (
                    <Field id="f-name" label="Full name">
                      <input id="f-name" className="input" value={form.name} onChange={setField('name')} autoComplete="name" placeholder="Juan Dela Cruz" required />
                    </Field>
                  )}

                  <Field id="f-user" label={isSignup ? 'Username' : 'Username or email'}>
                    <input
                      id="f-user"
                      className="input"
                      value={form.username}
                      onChange={setField('username')}
                      autoComplete="username"
                      autoCapitalize="none"
                      placeholder={isSignup ? 'e.g. juandelacruz' : 'username or you@lnu.edu.ph'}
                      required
                    />
                  </Field>

                  {isSignup && (
                    <>
                      <Field id="f-email" label="LNU email">
                        <input id="f-email" className="input" type="email" value={form.email} onChange={setField('email')} autoComplete="email" placeholder="you@lnu.edu.ph" required />
                      </Field>
                      <div className="auth-field grid grid-cols-2 gap-2.5">
                        <div>
                          <label htmlFor="f-course" className="label text-xs font-semibold uppercase tracking-wide text-ink/70">Course</label>
                          <input id="f-course" className="input" placeholder="BSIT" value={form.course} onChange={setField('course')} />
                        </div>
                        <div>
                          <label htmlFor="f-year" className="label text-xs font-semibold uppercase tracking-wide text-ink/70">Year</label>
                          <select id="f-year" className="input" value={form.year} onChange={setField('year')}>
                            <option value="">Choose</option>
                            {YEARS.map((y) => <option key={y}>{y}</option>)}
                          </select>
                        </div>
                      </div>
                    </>
                  )}

                  <PasswordField
                    id="f-pass"
                    label="Password"
                    value={form.password}
                    onChange={setField('password')}
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    placeholder={isSignup ? 'At least 6 characters' : 'Enter your password'}
                  />

                  {isSignup && (
                    <>
                      <PasswordField
                        id="f-pass2"
                        label="Confirm password"
                        value={form.confirm_password}
                        onChange={setField('confirm_password')}
                        autoComplete="new-password"
                        placeholder="Re-enter password"
                        status={typedConfirm ? (matches ? 'good' : 'bad') : null}
                      />
                      {typedConfirm && (
                        <p className={`-mt-1.5 flex items-center gap-1.5 text-xs font-medium ${matches ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`} aria-live="polite">
                          {matches ? <><Check className="h-3.5 w-3.5" /> Passwords match</> : <><X className="h-3.5 w-3.5" /> Passwords do not match</>}
                        </p>
                      )}
                      <label className="auth-field flex cursor-pointer items-start gap-2.5 rounded-xl border border-line bg-surface-alt p-3 text-xs leading-5">
                        <input
                          type="checkbox"
                          checked={agree}
                          onChange={(e) => setAgree(e.target.checked)}
                          className="mt-0.5 h-4 w-4 shrink-0 accent-blue-600"
                        />
                        <span className="text-ink/80">
                          I have read and agree to the{' '}
                          <button
                            type="button"
                            className="font-semibold text-link underline"
                            onClick={(e) => { e.preventDefault(); setShowTerms(true) }}
                          >
                            Terms and Conditions
                          </button>{' '}
                          (including Creator-only administration).
                        </span>
                      </label>
                    </>
                  )}

                  {error && (
                    <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:bg-red-500/15 dark:text-red-300">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="btn auth-submit w-full !rounded-full !py-2.5 text-sm"
                    disabled={busy || (isSignup && !agree)}
                  >
                    {busy ? 'Please wait...' : isSignup ? 'Create Student Account' : 'Sign In'}
                  </button>
                </form>
              )}

              {view === 'admin-login' && (
                <form onSubmit={submitAdmin} className="mx-auto w-full max-w-[350px] space-y-3.5" noValidate>
                  <button
                    type="button"
                    onClick={() => switchView('choose')}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-ink/60 transition hover:text-link"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back
                  </button>

                  <div className="rounded-xl border border-amber-300/60 bg-amber-50/80 p-3 dark:border-amber-500/30 dark:bg-amber-500/10">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
                      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
                      Creator-Only Administrator Access
                    </div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-amber-900/80 dark:text-amber-200/75">
                      This system maintains strictly one Administrator account accessible exclusively by the System Creator.
                    </p>
                  </div>

                  <Field id="a-user" label="Creator Username or Email">
                    <input
                      id="a-user"
                      className="input"
                      value={adminForm.username}
                      onChange={setAdminField('username')}
                      autoComplete="username"
                      autoCapitalize="none"
                      placeholder="Creator admin username"
                      required
                    />
                  </Field>

                  <PasswordField
                    id="a-pass"
                    label="Creator Password"
                    value={adminForm.password}
                    onChange={setAdminField('password')}
                    autoComplete="current-password"
                    placeholder="Enter creator password"
                  />

                  <PasswordField
                    id="a-key"
                    label="Creator Access Key"
                    value={adminForm.creator_key}
                    onChange={setAdminField('creator_key')}
                    autoComplete="off"
                    placeholder="Enter secret creator key"
                  />

                  {error && (
                    <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:bg-red-500/15 dark:text-red-300">
                      {error}
                    </p>
                  )}

                  <button type="submit" className="btn auth-submit w-full !rounded-full !py-2.5 text-sm" disabled={busy}>
                    <KeyRound className="h-4 w-4" aria-hidden />
                    {busy ? 'Verifying Creator...' : 'Enter Creator Console'}
                  </button>
                </form>
              )}
            </div>

            {/* Bottom Credit Mark */}
            <div className="mt-2 flex flex-col items-center border-t border-line/70 pt-4 text-center">
              <div className="flex items-center gap-2">
                <img
                  src="/img/logo.jpg"
                  alt=""
                  className="h-6 w-6 rounded-md bg-white object-contain p-0.5 shadow-sm ring-1 ring-black/5"
                />
                <span className="text-xs font-bold tracking-wider text-ink/85">SKILLSYNC</span>
              </div>
              <p className="mt-1 text-[11px] text-ink/45">Developed for Leyte Normal University</p>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Legal Footer */}
      <footer className="relative z-10 mt-6 text-center text-[11.5px] leading-5 text-ink/55">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span>SkillSync Ecosystem</span>
          <span aria-hidden>|</span>
          <button type="button" onClick={() => setShowTerms(true)} className="font-medium text-ink/75 underline-offset-2 hover:text-link hover:underline">
            Terms and Conditions
          </button>
        </div>
        <p className="mt-0.5 text-[11px] text-ink/45">
          SkillSync &ndash; Copyright &copy; 2026 Leyte Normal University. All Rights Reserved.
        </p>
      </footer>

      {/* Bottom-right floating circular Theme Toggle (exact LNU SIMS login placement) */}
      <button
        type="button"
        onClick={toggle}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className="fixed bottom-4 right-4 z-20 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-ink shadow-lift transition hover:scale-105 hover:border-brand-500 dark:bg-[#262626]"
      >
        {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-ink/80" />}
      </button>

      {showTerms && (
        <Modal title="Terms and Conditions" onClose={() => setShowTerms(false)} wide>
          <TermsText />
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn-ghost" onClick={() => setShowTerms(false)}>Close</button>
            {view === 'student-signup' && (
              <button type="button" className="btn" onClick={() => { setAgree(true); setShowTerms(false) }}>
                I Agree
              </button>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
