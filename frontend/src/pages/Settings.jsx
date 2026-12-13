import { useState } from 'react'
import { KeyRound, LogOut, UserCog } from 'lucide-react'
import { api } from '../api.js'
import { PageTitle } from '../components/ui.jsx'

function Section({ icon: Icon, title, hint, children }) {
  return (
    <section className="card p-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><Icon className="h-5 w-5 text-link" aria-hidden /> {title}</h2>
      {hint && <p className="mb-4 mt-1 text-sm text-ink/60">{hint}</p>}
      {children}
    </section>
  )
}

export default function Settings({ user, notify, refresh, onLogout }) {
  const [acct, setAcct] = useState({ name: user.name, email: user.email })
  const [pw, setPw] = useState({ current_password: '', new_password: '', confirm_password: '' })
  const [busy, setBusy] = useState('')
  const pwMismatch = pw.confirm_password && pw.new_password !== pw.confirm_password

  async function saveAccount(e) {
    e.preventDefault()
    setBusy('acct')
    try { await api('/me/account', { method: 'PUT', body: acct }); notify('Your account details were saved.'); refresh() }
    catch (err) { notify(err.message, false) } finally { setBusy('') }
  }
  async function savePassword(e) {
    e.preventDefault()
    if (pwMismatch) return notify('The two new passwords do not match.', false)
    setBusy('pw')
    try {
      await api('/me/password', { method: 'PUT', body: pw })
      setPw({ current_password: '', new_password: '', confirm_password: '' })
      notify('Your password was changed. Use the new one next time you log in.')
    } catch (err) { notify(err.message, false) } finally { setBusy('') }
  }

  return (
    <div>
      <PageTitle title="Settings" hint="Manage your account details and password." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Section icon={UserCog} title="Account details" hint="Your name is shown to other students. Your email is private.">
          <form onSubmit={saveAccount} className="space-y-4">
            <div><label htmlFor="s-name" className="label">Full name</label><input id="s-name" className="input" value={acct.name} onChange={(e) => setAcct({ ...acct, name: e.target.value })} autoComplete="name" /></div>
            <div><label htmlFor="s-email" className="label">Email</label><input id="s-email" type="email" className="input" value={acct.email} onChange={(e) => setAcct({ ...acct, email: e.target.value })} autoComplete="email" /></div>
            <p className="text-sm text-ink/60">Username: <b>@{user.username}</b> (cannot be changed)</p>
            <button className="btn" disabled={busy === 'acct'}>{busy === 'acct' ? 'Saving...' : 'Save details'}</button>
          </form>
        </Section>

        <Section icon={KeyRound} title="Change password" hint="Use at least 6 characters. Don't reuse a password from another site.">
          <form onSubmit={savePassword} className="space-y-4">
            {[['current_password', 'Current password', 'current-password'], ['new_password', 'New password', 'new-password'], ['confirm_password', 'Type the new password again', 'new-password']].map(([k, label, ac]) => (
              <div key={k}><label htmlFor={`s-${k}`} className="label">{label}</label>
                <input id={`s-${k}`} type="password" className={`input ${k === 'confirm_password' && pwMismatch ? '!border-red-400' : ''}`} value={pw[k]} onChange={(e) => setPw({ ...pw, [k]: e.target.value })} autoComplete={ac} /></div>
            ))}
            {pwMismatch && <p className="text-sm text-red-600 dark:text-red-400">The new passwords do not match yet.</p>}
            <button className="btn" disabled={busy === 'pw' || !pw.current_password || !pw.new_password}>{busy === 'pw' ? 'Saving...' : 'Change password'}</button>
          </form>
        </Section>

        <Section icon={LogOut} title="Log out" hint="Log out when you use a shared or school computer.">
          <button className="btn-danger" onClick={onLogout}><LogOut className="h-4 w-4" aria-hidden /> Log out of this device</button>
        </Section>
      </div>
    </div>
  )
}
