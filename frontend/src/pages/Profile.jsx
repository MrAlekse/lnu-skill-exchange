import { useRef, useState } from 'react'
import { Camera, Check, Circle, Eye, Trash2 } from 'lucide-react'
import { api } from '../api.js'
import AvatarCropModal from '../components/AvatarCropModal.jsx'
import { Avatar, PageTitle, StarRow } from '../components/ui.jsx'
import { Reveal } from '../motion.jsx'

const TYPES = ['image/png', 'image/jpeg']
const MAX_SOURCE = 8 * 1024 * 1024
const YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Irregular']

export default function Profile({ dash, notify, refresh, go, ask }) {
  const u = dash.user
  const [form, setForm] = useState({ course: u.course, year: u.year, bio: u.bio })
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState(null)
  const [cropFile, setCropFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const file = useRef(null)
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    try { await api('/me', { method: 'PUT', body: form }); notify('Your profile was saved.'); refresh() }
    catch (err) { notify(err.message, false) } finally { setBusy(false) }
  }

  function pickPhoto(e) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    if (!TYPES.includes(f.type) || !/\.(png|jpe?g)$/i.test(f.name)) {
      return notify('Only PNG and JPEG photos are allowed. Please choose a .png or .jpg file.', false)
    }
    if (f.size > MAX_SOURCE) {
      return notify('That photo is too big. Please choose one under 8 MB.', false)
    }
    setCropFile(f)
  }

  async function confirmCroppedPhoto(croppedFile, previewUrl) {
    setUploading(true)
    setPreview(previewUrl)
    const body = new FormData()
    body.append('photo', croppedFile)
    try {
      await api('/me/avatar', { method: 'POST', form: body })
      notify('Your new photo looks great!')
      setCropFile(null)
      await refresh()
    } catch (err) {
      notify(err.message, false)
    } finally {
      setUploading(false)
      setPreview(null)
    }
  }

  async function removePhoto() {
    if (!(await ask({ title: 'Remove your photo?', message: 'Your initials will be shown instead.', confirmLabel: 'Remove photo', danger: true }))) return
    try { await api('/me/avatar', { method: 'DELETE' }); notify('Photo removed.'); refresh() } catch (err) { notify(err.message, false) }
  }

  return (
    <Reveal deps={[]}>
      <PageTitle title="My Profile" hint={`Your profile is ${u.profile_progress}% complete. A full profile gets you better matches.`}
        action={<button className="btn-ghost" onClick={() => go('student', { id: u.id })}><Eye className="h-4 w-4" aria-hidden /> View my profile</button>} />
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          <section className="card p-5">
            <h2 className="mb-4 text-lg font-semibold">Profile photo</h2>
            <div className="flex flex-col items-center gap-5 sm:flex-row">
              <div className="relative">
                <Avatar person={{ ...u, avatar: preview || u.avatar }} size="h-28 w-28" text="text-3xl" />
                <button onClick={() => file.current?.click()} className="absolute bottom-0 right-0 flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white shadow-lift ring-4 ring-surface" aria-label="Change profile photo">
                  <Camera className="h-5 w-5" />
                </button>
              </div>
              <div className="text-center sm:text-left">
                <p className="font-semibold">{u.name}</p>
                <p className="text-sm text-ink/60">@{u.username} &bull; {u.email}</p>
                {dash.rating?.count > 0 && (
                  <button
                    type="button"
                    onClick={() => go('student', { id: u.id })}
                    className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 hover:underline dark:text-amber-400"
                  >
                    <StarRow rating={dash.rating.avg} size="h-3.5 w-3.5" />
                    <span>{dash.rating.avg} ({dash.rating.count} review{dash.rating.count === 1 ? '' : 's'})</span>
                  </button>
                )}
                <div className="mt-3 flex flex-wrap justify-center gap-2 sm:justify-start">
                  <button className="btn" onClick={() => file.current?.click()} disabled={!!preview}><Camera className="h-4 w-4" aria-hidden /> {preview ? 'Uploading...' : u.avatar ? 'Change photo' : 'Add a photo'}</button>
                  {u.avatar && <button className="btn-ghost" onClick={removePhoto}><Trash2 className="h-4 w-4" aria-hidden /> Remove</button>}
                </div>
                <p className="help">PNG or JPEG. You can crop and preview before saving.</p>
                <input ref={file} type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" className="hidden" onChange={pickPhoto} aria-label="Choose a profile photo" />
              </div>
            </div>
          </section>
          <form onSubmit={save} className="card space-y-4 p-5">
            <h2 className="text-lg font-semibold">About me</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label htmlFor="p-course" className="label">Course</label><input id="p-course" className="input" placeholder="e.g. BSIT" value={form.course} onChange={set('course')} /></div>
              <div><label htmlFor="p-year" className="label">Year level</label>
                <select id="p-year" className="input" value={form.year} onChange={set('year')}>
                  <option value="">Choose your year</option>
                  {[...new Set([...YEARS, form.year].filter(Boolean))].map((y) => <option key={y}>{y}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="p-bio" className="label">Short bio</label>
              <textarea id="p-bio" className="input min-h-28" maxLength={300} placeholder="Tell others what you enjoy and how you like to learn. For example: I love baking and want to get better at Excel!" value={form.bio} onChange={set('bio')} />
              <p className="help text-right">{form.bio.length}/300</p>
            </div>
            <button className="btn w-full sm:w-auto" disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</button>
            <p className="text-sm text-ink/60">Want to change your name, email or password? Go to <button type="button" className="font-medium text-link underline" onClick={() => go('settings')}>Settings</button>.</p>
          </form>
        </div>
        <section className="card h-fit p-5">
          <h2 className="mb-1 font-semibold">Profile checklist</h2>
          <div className="mb-4 h-2 overflow-hidden rounded-full bg-brand-100"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${u.profile_progress}%` }} /></div>
          <ul className="space-y-2.5 text-sm">
            {Object.entries(dash.checklist).map(([label, done]) => (
              <li key={label} className="flex items-center gap-2">
                {done ? <Check className="h-5 w-5 rounded-full bg-emerald-100 p-0.5 text-emerald-600 dark:bg-emerald-500/20" aria-hidden /> : <Circle className="h-5 w-5 text-ink/30" aria-hidden />}
                <span className={done ? 'line-through decoration-ink/30' : 'text-ink/80'}>{label}</span>
              </li>
            ))}
          </ul>
          <button className="btn-ghost mt-4 w-full" onClick={() => go('offer')}>Manage my skills</button>
        </section>
      </div>
      {cropFile && (
        <AvatarCropModal
          file={cropFile}
          uploading={uploading}
          onCancel={() => setCropFile(null)}
          onConfirm={confirmCroppedPhoto}
        />
      )}
    </Reveal>
  )
}
