import { useState } from 'react'
import { GraduationCap, Lightbulb, Plus, Trash2 } from 'lucide-react'
import { api } from '../api.js'
import { CATEGORY_STYLE, PageTitle } from '../components/ui.jsx'
import { Reveal } from '../motion.jsx'

const LEVELS = [['Beginner', 'Just starting'], ['Intermediate', 'Comfortable'], ['Advanced', 'Very good']]

export default function OfferSkill({ user, notify, refresh, ask, params }) {
  const [me, setMe] = useState(user)
  const [form, setForm] = useState({ name: '', category: 'Programming', level: 'Beginner', mode: params.mode === 'learn' ? 'learn' : 'teach' })
  const [busy, setBusy] = useState(false)
  const set = (k, v) => setForm({ ...form, [k]: v })
  const teach = form.mode === 'teach'

  async function add(e) {
    e.preventDefault()
    if (!form.name.trim()) return notify('Please type the name of the skill first.', false)
    setBusy(true)
    try {
      setMe(await api('/skills', { method: 'POST', body: form }))
      setForm({ ...form, name: '' })
      notify(teach ? `Great! "${form.name}" was added to the skills you teach.` : `Saved! We will look for people who can teach you "${form.name}".`)
      refresh()
    } catch (err) { notify(err.message, false) } finally { setBusy(false) }
  }
  async function remove(mode, s) {
    if (!(await ask({ title: `Remove ${s.name}?`, message: 'You can add it again at any time.', confirmLabel: 'Remove', danger: true }))) return
    setMe(await api(`/skills/${mode}/${s.entry_id}`, { method: 'DELETE' }))
    notify(`${s.name} removed.`)
    refresh()
  }

  const List = ({ title, items, mode, icon: Icon, empty }) => (
    <section className="card p-5">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold"><Icon className="h-5 w-5 text-gold" aria-hidden /> {title} <span className="text-sm font-normal text-ink/50">({items.length})</span></h2>
      {items.length === 0 && <p className="rounded-xl bg-brand-50 p-4 text-sm text-ink/65">{empty}</p>}
      <ul className="space-y-2">
        {items.map((s) => {
          const st = CATEGORY_STYLE[s.category] || CATEGORY_STYLE.Others, CatIcon = st.icon
          return (
            <li key={s.entry_id} className="flex items-center gap-3 rounded-xl bg-brand-50 px-3 py-2.5 text-sm">
              <CatIcon className={`h-5 w-5 shrink-0 ${st.color}`} aria-hidden />
              <span className="min-w-0 flex-1"><span className="font-medium">{s.name}</span> <span className="text-ink/60">&bull; {s.level} &bull; {s.category}</span></span>
              <button onClick={() => remove(mode, s)} aria-label={`Remove ${s.name}`} title="Remove"
                className="flex h-10 w-10 items-center justify-center rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10"><Trash2 className="h-4 w-4" /></button>
            </li>
          )
        })}
      </ul>
    </section>
  )

  return (
    <Reveal deps={[]}>
      <PageTitle title="My Skills" hint="Add what you can teach and what you want to learn. We use both lists to find the best partners for you." />
      <form onSubmit={add} className="card mb-4 space-y-4 p-5">
        <fieldset>
          <legend className="label">1. Do you want to teach it or learn it?</legend>
          <div className="grid grid-cols-2 gap-2 sm:max-w-md">
            {[['teach', 'I can teach it', GraduationCap], ['learn', 'I want to learn it', Lightbulb]].map(([id, label, Icon]) => (
              <button type="button" key={id} onClick={() => set('mode', id)} aria-pressed={form.mode === id}
                className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border-2 px-3 text-sm font-semibold transition ${form.mode === id ? 'border-brand bg-brand text-white' : 'border-brand-100 text-ink/75 hover:border-brand-500'}`}>
                <Icon className="h-4 w-4" aria-hidden /> {label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="sk-name" className="label">2. Name of the skill</label>
            <input id="sk-name" className="input" placeholder="e.g. Photography, Excel, Guitar" value={form.name} onChange={(e) => set('name', e.target.value)} />
          </div>
          <div>
            <label htmlFor="sk-cat" className="label">3. Category</label>
            <select id="sk-cat" className="input" value={form.category} onChange={(e) => set('category', e.target.value)}>
              {Object.keys(CATEGORY_STYLE).map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
        </div>
        <fieldset>
          <legend className="label">4. {teach ? 'How good are you at it?' : 'What teacher level do you need at least?'}</legend>
          <div className="grid grid-cols-3 gap-2 sm:max-w-lg">
            {LEVELS.map(([lvl, note]) => (
              <button type="button" key={lvl} onClick={() => set('level', lvl)} aria-pressed={form.level === lvl}
                className={`rounded-xl border-2 px-2 py-2 text-center transition ${form.level === lvl ? 'border-brand bg-brand-100' : 'border-brand-100 hover:border-brand-500'}`}>
                <span className="block text-sm font-semibold">{lvl}</span><span className="block text-xs text-ink/60">{note}</span>
              </button>
            ))}
          </div>
        </fieldset>
        <button className="btn w-full sm:w-auto" disabled={busy}><Plus className="h-4 w-4" aria-hidden /> {busy ? 'Saving...' : 'Save skill'}</button>
      </form>
      <div className="grid gap-4 lg:grid-cols-2">
        <List title="Skills I can teach" items={me.teach} mode="teach" icon={GraduationCap} empty="Nothing yet. Everyone is good at something: cooking, a sport, an app, a subject..." />
        <List title="Skills I want to learn" items={me.learn} mode="learn" icon={Lightbulb} empty="Nothing yet. Add something you are curious about." />
      </div>
    </Reveal>
  )
}
