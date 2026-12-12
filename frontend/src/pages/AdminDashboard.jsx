import { useMemo, useState } from 'react'
import {
  ArrowRight, ArrowRightLeft, BookOpen, CheckCircle2, Clock,
  KeyRound, LogOut, Monitor, Moon, Palette, Pencil, Plus,
  Search, ShieldCheck, Sun, Trash2, Type, UserCog, Users, X,
} from 'lucide-react'
import { api } from '../api.js'
import { Avatar, Empty, Modal, PageTitle, STATUS } from '../components/ui.jsx'
import { GreetingBanner } from './Dashboard.jsx'
import { useTheme } from '../theme.js'

const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', '5th Year']
const LEVELS = ['Beginner', 'Intermediate', 'Advanced']

function StatTile({ icon: Icon, iconBg, label, value, sub, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="card flex flex-col items-start p-4 text-left transition hover:-translate-y-0.5 hover:border-brand-500/40 hover:shadow-lift sm:p-5"
    >
      <span className={`mb-3 flex h-9 w-9 items-center justify-center rounded-full ${iconBg}`}>
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <p className="text-xs font-medium text-ink/65">{label}</p>
      <p className="mt-1.5 text-2xl font-bold tracking-tight text-ink">{value}</p>
      <p className="mt-0.5 text-[11px] text-ink/45">{sub}</p>
    </button>
  )
}

/* Native <dialog> modal allowing the Creator Admin to edit any user's profile, password & skills */
function EditUserModal({ user, categories, onClose, onSaved, notify, ask }) {
  const [target, setTarget] = useState(user)
  const [form, setForm] = useState({
    name: user.name || '',
    username: user.username || '',
    email: user.email || '',
    course: user.course || '',
    year: user.year || '',
    bio: user.bio || '',
    online: Boolean(user.online),
    new_password: '',
  })
  const [skillForm, setSkillForm] = useState({
    name: '',
    category: categories[0] || 'Programming',
    level: 'Beginner',
    mode: 'teach',
  })
  const [busy, setBusy] = useState(false)
  const [skillBusy, setSkillBusy] = useState(false)

  const setField = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  async function saveUser(e) {
    e.preventDefault()
    setBusy(true)
    try {
      const updated = await api(`/admin/users/${target.id}`, {
        method: 'PUT',
        body: {
          name: form.name,
          username: form.username,
          email: form.email,
          course: form.course,
          year: form.year,
          bio: form.bio,
          online: form.online,
          ...(form.new_password ? { new_password: form.new_password } : {}),
        },
      })
      setTarget(updated)
      setForm((f) => ({ ...f, new_password: '' }))
      notify(`Updated ${updated.name}'s account data.`)
      onSaved()
      onClose()
    } catch (err) {
      notify(err.message, false)
    } finally {
      setBusy(false)
    }
  }

  async function clearAvatar() {
    const ok = await ask({
      title: `Remove ${target.name}'s profile photo?`,
      message: 'Their uploaded photo will be deleted and replaced with initials.',
      confirmLabel: 'Remove photo',
      danger: true,
    })
    if (!ok) return
    try {
      const updated = await api(`/admin/users/${target.id}`, {
        method: 'PUT',
        body: { remove_avatar: true },
      })
      setTarget(updated)
      notify('User photo removed.')
      onSaved()
    } catch (err) {
      notify(err.message, false)
    }
  }

  async function addSkill(e) {
    e.preventDefault()
    if (!skillForm.name.trim()) return notify('Enter a skill name first.', false)
    setSkillBusy(true)
    try {
      const updated = await api(`/admin/users/${target.id}/skills`, {
        method: 'POST',
        body: skillForm,
      })
      setTarget(updated)
      setSkillForm((s) => ({ ...s, name: '' }))
      notify('Skill added to user profile.')
      onSaved()
    } catch (err) {
      notify(err.message, false)
    } finally {
      setSkillBusy(false)
    }
  }

  async function removeSkill(mode, entry) {
    try {
      const updated = await api(`/admin/users/${target.id}/skills/${mode}/${entry.entry_id}`, {
        method: 'DELETE',
      })
      setTarget(updated)
      notify(`Removed "${entry.name}" from ${target.name}.`)
      onSaved()
    } catch (err) {
      notify(err.message, false)
    }
  }

  return (
    <Modal title={`Edit User: ${target.name}`} onClose={onClose} wide>
      <div className="space-y-6">
        {/* User header & photo removal */}
        <div className="card-inner flex flex-wrap items-center justify-between gap-3 p-3.5">
          <div className="flex items-center gap-3">
            <Avatar person={target} size="h-12 w-12" text="text-sm" dot />
            <div>
              <p className="text-sm font-bold text-ink">{target.name}</p>
              <p className="text-xs text-ink/55">ID #{target.id} &middot; @{target.username}</p>
            </div>
          </div>
          {target.avatar && (
            <button type="button" onClick={clearAvatar} className="btn-ghost !min-h-[36px] text-xs text-red-600 dark:text-red-400">
              <Trash2 className="h-3.5 w-3.5" aria-hidden /> Remove photo
            </button>
          )}
        </div>

        {/* Profile & Account Data Form */}
        <form onSubmit={saveUser} className="space-y-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="eu-name" className="label">Full name</label>
              <input id="eu-name" className="input" value={form.name} onChange={setField('name')} required />
            </div>
            <div>
              <label htmlFor="eu-user" className="label">Username</label>
              <input id="eu-user" className="input" value={form.username} onChange={setField('username')} required />
            </div>
            <div>
              <label htmlFor="eu-email" className="label">Email address</label>
              <input id="eu-email" type="email" className="input" value={form.email} onChange={setField('email')} required />
            </div>
            <div>
              <label htmlFor="eu-course" className="label">Course / Program</label>
              <input id="eu-course" className="input" value={form.course} onChange={setField('course')} placeholder="e.g. BSIT" />
            </div>
            <div>
              <label htmlFor="eu-year" className="label">Year level</label>
              <select id="eu-year" className="input" value={form.year} onChange={setField('year')}>
                <option value="">Unspecified</option>
                {[...new Set([...YEARS, form.year].filter(Boolean))].map((y) => (
                  <option key={y}>{y}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="eu-pass" className="label">Reset password <span className="font-normal text-ink/45">(optional)</span></label>
              <input
                id="eu-pass"
                type="password"
                className="input"
                value={form.new_password}
                onChange={setField('new_password')}
                placeholder="Leave blank to keep current"
                autoComplete="new-password"
              />
            </div>
          </div>

          <div>
            <label htmlFor="eu-bio" className="label">Bio</label>
            <textarea id="eu-bio" className="input min-h-20" maxLength={300} value={form.bio} onChange={setField('bio')} />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink/80">
            <input
              type="checkbox"
              checked={form.online}
              onChange={(e) => setForm((f) => ({ ...f, online: e.target.checked }))}
              className="h-4 w-4 accent-blue-600"
            />
            Mark user as currently online
          </label>

          <div className="flex flex-wrap justify-end gap-2 border-t border-line pt-4">
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn" disabled={busy}>
              {busy ? 'Saving...' : 'Save User Data'}
            </button>
          </div>
        </form>

        {/* Manage User's Teaching & Learning Skills */}
        <div className="space-y-3 border-t border-line pt-5">
          <h2 className="text-sm font-bold text-ink">Manage User Skills</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ['teach', 'Can Teach', target.teach || []],
              ['learn', 'Wants to Learn', target.learn || []],
            ].map(([mode, title, list]) => (
              <div key={mode} className="card-inner p-3">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink/55">{title} ({list.length})</p>
                {list.length === 0 ? (
                  <p className="text-xs text-ink/45">None listed</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {list.map((s) => (
                      <span
                        key={s.entry_id}
                        className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-ink border border-line"
                      >
                        {s.name}
                        <span className="text-[10px] text-ink/45">({s.level[0]})</span>
                        <button
                          type="button"
                          onClick={() => removeSkill(mode, s)}
                          className="ml-0.5 rounded-full p-0.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-500/15"
                          aria-label={`Remove ${s.name}`}
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <form onSubmit={addSkill} className="card-inner grid gap-2 p-3 sm:grid-cols-[1fr_auto_auto_auto_auto]">
            <input
              className="input !min-h-[36px] text-xs"
              placeholder="Add a skill (e.g. Python)"
              value={skillForm.name}
              onChange={(e) => setSkillForm((s) => ({ ...s, name: e.target.value }))}
            />
            <select
              className="input !min-h-[36px] text-xs"
              value={skillForm.mode}
              onChange={(e) => setSkillForm((s) => ({ ...s, mode: e.target.value }))}
            >
              <option value="teach">Teach</option>
              <option value="learn">Learn</option>
            </select>
            <select
              className="input !min-h-[36px] text-xs"
              value={skillForm.category}
              onChange={(e) => setSkillForm((s) => ({ ...s, category: e.target.value }))}
            >
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
            <select
              className="input !min-h-[36px] text-xs"
              value={skillForm.level}
              onChange={(e) => setSkillForm((s) => ({ ...s, level: e.target.value }))}
            >
              {LEVELS.map((l) => <option key={l}>{l}</option>)}
            </select>
            <button type="submit" className="btn !min-h-[36px] !px-3 text-xs" disabled={skillBusy}>
              <Plus className="h-3.5 w-3.5" aria-hidden /> Add
            </button>
          </form>
        </div>
      </div>
    </Modal>
  )
}

/* Responsive Semantic Users Table (Modern Web Guidance @container stacked layout) */
function UsersTable({ users, onEdit, onDelete }) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-labelledby="admin-users-caption"
      className="admin-table-wrap rounded-2xl border border-line bg-surface"
    >
      <table className="admin-table text-left text-sm">
        <caption id="admin-users-caption" className="sr-only">
          Registered student accounts managed by the Creator Admin
        </caption>
        <thead className="bg-surface-alt text-xs font-bold uppercase tracking-wider text-ink/55">
          <tr>
            <th scope="col" className="border-b border-line px-4 py-3">Student</th>
            <th scope="col" className="border-b border-line px-4 py-3">Email</th>
            <th scope="col" className="border-b border-line px-4 py-3">Program &amp; Year</th>
            <th scope="col" className="border-b border-line px-4 py-3">Skills</th>
            <th scope="col" className="border-b border-line px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {users.map((u) => (
            <tr key={u.id} className="transition hover:bg-surface-alt/60">
              <th scope="row" className="px-4 py-3 font-normal">
                <div className="flex items-center gap-3">
                  <Avatar person={u} size="h-9 w-9" text="text-xs" dot />
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-ink">{u.name}</p>
                    <p className="truncate text-xs text-ink/50">@{u.username}</p>
                  </div>
                </div>
              </th>
              <td data-label="Email" className="px-4 py-3 text-xs text-ink/75">{u.email}</td>
              <td data-label="Program" className="px-4 py-3 text-xs">
                <span className="font-semibold text-ink">{u.course || '—'}</span>
                {u.year && <span className="ml-1.5 text-ink/55">&bull; {u.year}</span>}
              </td>
              <td data-label="Skills" className="px-4 py-3 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <span className="rounded-md bg-blue-50 px-2 py-0.5 font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                    {u.teach.length} teach
                  </span>
                  <span className="rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
                    {u.learn.length} learn
                  </span>
                </span>
              </td>
              <td data-label="Actions" className="px-4 py-3">
                <div className="flex items-center gap-1.5 sm:justify-end">
                  <button
                    type="button"
                    onClick={() => onEdit(u)}
                    className="btn-ghost !min-h-[34px] !px-3 !py-1 text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(u)}
                    className="inline-flex min-h-[34px] items-center justify-center rounded-xl border border-red-200 px-2.5 text-red-600 transition hover:bg-red-50 dark:border-red-500/30 dark:text-red-400 dark:hover:bg-red-500/15"
                    aria-label={`Delete ${u.name}`}
                    title={`Delete ${u.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* Creator Admin Security & Settings View */
function AdminSettings({ admin, notify, refresh, onLogout }) {
  const { theme, setTheme, largeText, setLargeText } = useTheme()
  const [acct, setAcct] = useState({ name: admin.name, username: admin.username, email: admin.email })
  const [sec, setSec] = useState({ current_password: '', new_password: '', confirm_password: '', new_creator_key: '' })
  const [busy, setBusy] = useState('')

  async function saveAccount(e) {
    e.preventDefault()
    setBusy('acct')
    try {
      await api('/admin/account', { method: 'PUT', body: acct })
      notify('Creator Admin details updated.')
      refresh()
    } catch (err) {
      notify(err.message, false)
    } finally {
      setBusy('')
    }
  }

  async function saveSecurity(e) {
    e.preventDefault()
    setBusy('sec')
    try {
      await api('/admin/security', { method: 'PUT', body: sec })
      setSec({ current_password: '', new_password: '', confirm_password: '', new_creator_key: '' })
      notify('Creator security credentials updated successfully.')
    } catch (err) {
      notify(err.message, false)
    } finally {
      setBusy('')
    }
  }

  const choice = (active) =>
    `flex min-h-[68px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 p-3 text-xs font-semibold transition ${
      active ? 'border-brand bg-brand-50 text-link dark:bg-blue-500/15' : 'border-line hover:border-brand-500/50'
    }`

  return (
    <div className="space-y-5">
      <PageTitle
        title="Creator Security & Settings"
        hint="Manage the sole Creator Administrator credentials, Creator Access Key, and interface theme."
      />

      <div className="rounded-2xl border border-amber-300/70 bg-amber-50/80 p-4 text-sm dark:border-amber-500/30 dark:bg-amber-500/10">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden />
          <div>
            <p className="font-bold text-ink">Single Creator-Only Admin Policy Active</p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink/75">
              This database enforces strictly one Administrator account. No additional admin accounts can be registered.
              Keep your password and Creator Access Key private.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card p-5">
          <h2 className="mb-1 flex items-center gap-2 text-base font-bold">
            <Palette className="h-4 w-4 text-link" aria-hidden /> Appearance
          </h2>
          <p className="mb-4 text-xs text-ink/55">Choose Light, Dark, or Automatic (follows your system).</p>
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Theme">
            {[['light', 'Light', Sun], ['dark', 'Dark', Moon], ['system', 'Automatic', Monitor]].map(([id, lbl, Icon]) => (
              <button key={id} type="button" role="radio" aria-checked={theme === id} onClick={() => setTheme(id)} className={choice(theme === id)}>
                <Icon className="h-4 w-4" aria-hidden /> {lbl}
              </button>
            ))}
          </div>
          <label className="mt-4 flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line bg-surface-alt p-3.5">
            <span className="flex items-center gap-3">
              <Type className="h-4 w-4 text-link" aria-hidden />
              <span>
                <span className="block text-sm font-semibold">Bigger text</span>
                <span className="block text-xs text-ink/55">Increases UI readability</span>
              </span>
            </span>
            <input type="checkbox" role="switch" checked={largeText} onChange={(e) => setLargeText(e.target.checked)} className="peer sr-only" />
            <span className="relative h-6 w-11 shrink-0 rounded-full bg-ink/20 transition after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:bg-brand peer-checked:after:translate-x-5" aria-hidden />
          </label>
        </section>

        <section className="card p-5">
          <h2 className="mb-1 flex items-center gap-2 text-base font-bold">
            <UserCog className="h-4 w-4 text-link" aria-hidden /> Creator Account Details
          </h2>
          <p className="mb-4 text-xs text-ink/55">Update your administrator display name, username, and email.</p>
          <form onSubmit={saveAccount} className="space-y-3">
            <div>
              <label htmlFor="ad-name" className="label">Display name</label>
              <input id="ad-name" className="input" value={acct.name} onChange={(e) => setAcct({ ...acct, name: e.target.value })} required />
            </div>
            <div>
              <label htmlFor="ad-user" className="label">Creator username</label>
              <input id="ad-user" className="input" value={acct.username} onChange={(e) => setAcct({ ...acct, username: e.target.value })} required />
            </div>
            <div>
              <label htmlFor="ad-email" className="label">Creator email</label>
              <input id="ad-email" type="email" className="input" value={acct.email} onChange={(e) => setAcct({ ...acct, email: e.target.value })} required />
            </div>
            <button type="submit" className="btn" disabled={busy === 'acct'}>
              {busy === 'acct' ? 'Saving...' : 'Save Creator Profile'}
            </button>
          </form>
        </section>

        <section className="card p-5">
          <h2 className="mb-1 flex items-center gap-2 text-base font-bold">
            <KeyRound className="h-4 w-4 text-link" aria-hidden /> Change Password &amp; Creator Access Key
          </h2>
          <p className="mb-4 text-xs text-ink/55">Confirm your current password to rotate your password or secret Creator Access Key.</p>
          <form onSubmit={saveSecurity} className="space-y-3">
            <div>
              <label htmlFor="as-cur" className="label">Current password</label>
              <input id="as-cur" type="password" className="input" value={sec.current_password} onChange={(e) => setSec({ ...sec, current_password: e.target.value })} required />
            </div>
            <div>
              <label htmlFor="as-new" className="label">New password <span className="font-normal text-ink/45">(optional, min 8 chars)</span></label>
              <input id="as-new" type="password" className="input" value={sec.new_password} onChange={(e) => setSec({ ...sec, new_password: e.target.value })} />
            </div>
            <div>
              <label htmlFor="as-conf" className="label">Confirm new password</label>
              <input id="as-conf" type="password" className="input" value={sec.confirm_password} onChange={(e) => setSec({ ...sec, confirm_password: e.target.value })} />
            </div>
            <div>
              <label htmlFor="as-key" className="label">New Creator Access Key <span className="font-normal text-ink/45">(optional, min 6 chars)</span></label>
              <input id="as-key" type="password" className="input" value={sec.new_creator_key} onChange={(e) => setSec({ ...sec, new_creator_key: e.target.value })} placeholder="Leave blank to keep current key" />
            </div>
            <button type="submit" className="btn" disabled={busy === 'sec' || !sec.current_password}>
              {busy === 'sec' ? 'Updating...' : 'Update Credentials'}
            </button>
          </form>
        </section>

        <section className="card flex flex-col justify-between p-5">
          <div>
            <h2 className="mb-1 flex items-center gap-2 text-base font-bold">
              <LogOut className="h-4 w-4 text-red-500" aria-hidden /> End Creator Session
            </h2>
            <p className="text-xs text-ink/55">Sign out of the Creator Admin Console when you finish editing user data.</p>
          </div>
          <div className="mt-5">
            <button type="button" className="btn-danger" onClick={onLogout}>
              <LogOut className="h-4 w-4" aria-hidden /> Log out of Creator Console
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

export default function AdminDashboard({ page, data, go, notify, refresh, ask, onLogout }) {
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState(null)

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return data.users
    return data.users.filter((u) =>
      u.name.toLowerCase().includes(q) ||
      u.username.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.course || '').toLowerCase().includes(q) ||
      u.teach.some((s) => s.name.toLowerCase().includes(q)) ||
      u.learn.some((s) => s.name.toLowerCase().includes(q))
    )
  }, [data.users, query])

  async function deleteUser(u) {
    const ok = await ask({
      title: `Delete ${u.name}'s account?`,
      message: `This permanently removes @${u.username}, all their skills, exchange requests, and messages. This cannot be undone.`,
      confirmLabel: 'Delete account',
      cancelLabel: 'Cancel',
      danger: true,
    })
    if (!ok) return
    try {
      await api(`/admin/users/${u.id}`, { method: 'DELETE' })
      notify(`Deleted account "${u.name}".`)
      refresh()
    } catch (err) {
      notify(err.message, false)
    }
  }

  async function changeReqStatus(r, status) {
    try {
      await api(`/admin/requests/${r.id}`, { method: 'PUT', body: { status } })
      notify(`Request #${r.id} marked as ${status}.`)
      refresh()
    } catch (err) {
      notify(err.message, false)
    }
  }

  if (page === 'admin-settings') {
    return <AdminSettings admin={data.admin} notify={notify} refresh={refresh} onLogout={onLogout} />
  }

  if (page === 'admin-requests') {
    return (
      <div className="space-y-4">
        <PageTitle
          title="All Platform Exchanges"
          hint="Review and moderate skill exchange requests across all LNU students."
        />
        {data.requests.length === 0 ? (
          <Empty icon={ArrowRightLeft} title="No exchange requests yet">
            Requests created by students will appear here.
          </Empty>
        ) : (
          <ul className="space-y-3">
            {data.requests.map((r) => {
              const st = STATUS[r.status] || STATUS.cancelled
              return (
                <li key={r.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-ink">
                      {r.sender_name} <span className="font-normal text-ink/50">&rarr;</span> {r.receiver_name}
                    </p>
                    <p className="mt-0.5 text-xs text-ink/65">
                      Wants <b>{r.skill_wanted || '—'}</b> &middot; Offers <b>{r.skill_offered || '—'}</b>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.cls}`}>{st.label}</span>
                    <select
                      aria-label={`Change status for request ${r.id}`}
                      value={r.status}
                      onChange={(e) => changeReqStatus(r, e.target.value)}
                      className="input !min-h-[34px] !w-auto !py-1 text-xs"
                    >
                      <option value="pending">Pending</option>
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Declined</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    )
  }

  if (page === 'admin-users') {
    return (
      <div className="space-y-4">
        <PageTitle
          title="Manage User Data"
          hint="Creator-only directory. Edit any student's profile details, credentials, photo, or listed skills."
          action={
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
              <ShieldCheck className="h-4 w-4" aria-hidden /> {data.users.length} Total Users
            </span>
          }
        />

        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/45" aria-hidden />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, username, email, course, or skill..."
            aria-label="Filter users"
            className="input pl-10"
          />
        </div>

        {filteredUsers.length === 0 ? (
          <Empty icon={Users} title="No matching users">Try clearing your search query.</Empty>
        ) : (
          <UsersTable users={filteredUsers} onEdit={setEditing} onDelete={deleteUser} />
        )}

        {editing && (
          <EditUserModal
            user={editing}
            categories={data.categories}
            onClose={() => setEditing(null)}
            onSaved={refresh}
            notify={notify}
            ask={ask}
          />
        )}
      </div>
    )
  }

  /* Default: admin-overview (LNU SIMS 2-column dashboard layout) */
  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <GreetingBanner
            firstName={data.admin.name}
            subtitle="Creator-Only Administration Console · Strictly One Admin Account"
            actions={
              <button
                type="button"
                onClick={() => go('admin-users')}
                className="inline-flex items-center gap-1.5 rounded-full bg-blue-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-400"
              >
                Edit User Data <ArrowRight className="h-3.5 w-3.5" />
              </button>
            }
          />

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <StatTile
              icon={Users}
              iconBg="bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400"
              label="Total Users"
              value={data.stats.students}
              sub="Registered students"
              onClick={() => go('admin-users')}
            />
            <StatTile
              icon={BookOpen}
              iconBg="bg-orange-50 text-orange-500 dark:bg-orange-500/15 dark:text-orange-400"
              label="Total Skills"
              value={data.stats.skills}
              sub="Unique skills"
              onClick={() => go('admin-users')}
            />
            <StatTile
              icon={Clock}
              iconBg="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
              label="Pending Swaps"
              value={data.stats.pending_requests}
              sub="Awaiting reply"
              onClick={() => go('admin-requests')}
            />
            <StatTile
              icon={CheckCircle2}
              iconBg="bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400"
              label="Accepted Swaps"
              value={data.stats.accepted_requests}
              sub="Active exchanges"
              onClick={() => go('admin-requests')}
            />
          </div>

          {/* Quick User Management Table */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-bold text-ink">User Accounts Directory</h2>
                <p className="text-xs text-ink/55">Click Edit on any user to update their profile data, password, or skills</p>
              </div>
              <button
                type="button"
                onClick={() => go('admin-users')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-link hover:underline"
              >
                Full Directory <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <UsersTable users={data.users.slice(0, 6)} onEdit={setEditing} onDelete={deleteUser} />
          </section>
        </div>

        {/* Right Widget Column */}
        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">
              <ShieldCheck className="h-4 w-4 text-amber-500" aria-hidden /> Creator Access Status
            </h2>
            <div className="mt-3.5 space-y-2.5 text-xs">
              <div className="card-inner p-3">
                <p className="text-ink/55">Sole Admin Account</p>
                <p className="mt-0.5 font-bold text-ink">@{data.admin.username}</p>
              </div>
              <div className="card-inner p-3">
                <p className="text-ink/55">Access Policy</p>
                <p className="mt-0.5 font-semibold text-emerald-600 dark:text-emerald-400">
                  Restricted to System Creator Only
                </p>
              </div>
              <button
                type="button"
                onClick={() => go('admin-settings')}
                className="btn-ghost w-full text-xs"
              >
                Manage Security Keys
              </button>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="mb-3.5 text-[15px] font-bold text-ink">Most Wanted Skills</h2>
            {data.stats.popular_skills?.length === 0 ? (
              <p className="text-xs text-ink/50">No learning goals recorded yet.</p>
            ) : (
              <ul className="space-y-2.5">
                {data.stats.popular_skills.map((s) => (
                  <li key={s.name} className="card-inner flex items-center justify-between px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-ink">{s.name}</span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-bold text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                      {s.wanted} learners
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {editing && (
        <EditUserModal
          user={editing}
          categories={data.categories}
          onClose={() => setEditing(null)}
          onSaved={refresh}
          notify={notify}
          ask={ask}
        />
      )}
    </div>
  )
}
