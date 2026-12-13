import {
  AlertCircle, ArrowRight, ArrowRightLeft, BookOpen, Calendar, CheckCircle2,
  Clock, GraduationCap, Lightbulb, MapPin, RefreshCw, Sparkles, Undo2, User,
} from 'lucide-react'
import { Avatar, CATEGORY_STYLE, ACTIVITY_ICON } from '../components/ui.jsx'
import { formatSessionDateTime } from '../components/LocationTrackerModal.jsx'
import { Reveal } from '../motion.jsx'

function getGreeting() {
  const h = new Date().getHours()
  if (h < 12) return 'Good Morning'
  if (h < 18) return 'Good Afternoon'
  return 'Good Evening'
}

function getTodayLabel() {
  try {
    return new Date().toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    })
  } catch {
    return 'Welcome back'
  }
}

export function GreetingBanner({ firstName, subtitle, actions }) {
  return (
    <section className="hero relative overflow-hidden rounded-2xl bg-[#0e1a3a] px-6 py-7 text-white shadow-card sm:px-8 sm:py-8">

      <svg
        viewBox="0 0 900 220"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden
      >
        <defs>
          <linearGradient id="sims-sky" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#09122c" />
            <stop offset="55%" stopColor="#17275c" />
            <stop offset="100%" stopColor="#26387c" />
          </linearGradient>
          <radialGradient id="sims-moon" cx="28%" cy="22%" r="36%">
            <stop offset="0%" stopColor="#93c5fd" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="900" height="220" fill="url(#sims-sky)" />
        <rect width="900" height="220" fill="url(#sims-moon)" />

        {[
          [90, 32, 1.3], [190, 52, 1], [310, 24, 1.5], [440, 44, 1.1],
          [560, 28, 1.6], [680, 54, 1.2], [790, 30, 1.4], [855, 62, 1],
        ].map(([cx, cy, r], i) => (
          <circle key={i} cx={cx} cy={cy} r={r} fill="#e0f2fe" opacity="0.65" />
        ))}

        <path d="M0 220 L120 120 L230 175 L380 110 L510 180 L650 75 L790 165 L900 105 L900 220 Z" fill="#172e54" opacity="0.65" />

        <path d="M160 220 L300 95 L430 220 Z" fill="#114b5f" opacity="0.55" />
        <path d="M300 95 L350 220 L430 220 Z" fill="#0d3b4c" opacity="0.7" />
        <path d="M470 220 L635 55 L780 220 Z" fill="#1d5b73" opacity="0.65" />
        <path d="M635 55 L695 220 L780 220 Z" fill="#0e3a52" opacity="0.82" />
        <path d="M680 220 L815 92 L900 185 L900 220 Z" fill="#164e63" opacity="0.65" />

        <path d="M0 220 L85 155 L180 220 Z" fill="#0b2545" opacity="0.75" />
        <path d="M740 220 L875 128 L900 155 L900 220 Z" fill="#0f766e" opacity="0.38" />
      </svg>

      <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="hero-line text-2xl font-bold tracking-tight sm:text-[32px] sm:leading-tight">
            {getGreeting()}, {firstName}!
          </h1>
          <p className="hero-line mt-1.5 text-sm font-semibold text-white/95 sm:text-[15px]">
            Today is {getTodayLabel()}
          </p>
          <p className="hero-line mt-1 text-xs text-blue-100/75 sm:text-[13px]">
            {subtitle || 'SkillSync · Share Skills. Grow Together.'}
          </p>
        </div>
        {actions && <div className="hero-line flex flex-wrap gap-2">{actions}</div>}
      </div>
    </section>
  )
}

function StatCard({ icon: Icon, iconBg, label, value, sub, onClick }) {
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

function ProfileUpdateStatus({ checklist, go }) {
  const entries = [
    { key: 'Basic info', label: 'Personal Information', icon: User, target: 'settings' },
    { key: 'Course and year', label: 'Academic Program & Year', icon: GraduationCap, target: 'profile' },
    { key: 'Bio', label: 'Short Bio & Interests', icon: BookOpen, target: 'profile' },
    { key: 'A skill you teach', label: 'Teaching Skills', icon: Sparkles, target: 'offer' },
    { key: 'A skill you want to learn', label: 'Learning Goals', icon: Lightbulb, target: 'offer', params: { mode: 'learn' } },
  ]

  return (
    <section className="card p-5">
      <h2 className="mb-3.5 text-[15px] font-bold text-ink">Profile Update Status</h2>
      <div className="space-y-2.5">
        {entries.map(({ key, label, icon: Icon, target, params }) => {
          const done = Boolean(checklist?.[key])
          return (
            <div
              key={key}
              className="card-inner flex items-center gap-3 px-3.5 py-3 transition hover:border-brand-500/40"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-semibold text-ink">{label}</p>
                <span
                  className={`mt-1 inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    done
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                      : 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                  }`}
                >
                  {done ? 'UPDATED' : 'PENDING'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => go(target, params || {})}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-link hover:underline"
              >
                View More <ArrowRight className="h-3.5 w-3.5" aria-hidden />
              </button>
            </div>
          )
        })}
      </div>
    </section>
  )
}

function ExchangeOverviewColumn({ user, topMatch, go }) {
  const ready = user.teach.length > 0 && user.learn.length > 0

  return (
    <div className="flex flex-col gap-4">

      <section className="card p-5">
        <h2 className="text-[15px] font-bold text-ink">Current Exchange Details</h2>
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          <span className="text-lg font-bold text-ink">{user.year || 'LNU Student'}</span>
          <span
            className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
              ready
                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                : 'bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300'
            }`}
          >
            {ready ? 'ACTIVE' : 'PENDING'}
          </span>
        </div>
        <p className="mt-1.5 text-sm font-semibold text-ink/85">
          {user.course || 'Complete your course in My Profile'}
        </p>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3 text-xs">
          <span className="text-ink/55">
            {user.teach.length > 0
              ? `Teaching: ${user.teach.slice(0, 2).map((s) => s.name).join(', ')}`
              : 'No teaching skills listed yet'}
          </span>
          <button
            type="button"
            onClick={() => go('offer')}
            className="inline-flex shrink-0 items-center gap-1 font-semibold text-link hover:underline"
          >
            View More <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </button>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3.5">
        <button
          type="button"
          onClick={() => go('match')}
          className="group flex flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#1d9bf0] to-[#1373e6] p-5 text-center text-white shadow-card transition hover:-translate-y-0.5 hover:brightness-105"
        >
          <p className="text-sm font-semibold">Skill Match</p>
          <RefreshCw className="my-4 h-11 w-11 stroke-[1.75] transition duration-500 group-hover:rotate-180" aria-hidden />
          <span className="text-xs font-medium text-blue-100">Find a Partner &rarr;</span>
        </button>

        <button
          type="button"
          onClick={() => (topMatch ? go('student', { id: topMatch.id }) : go('offer'))}
          className="card flex flex-col items-center justify-center p-5 text-center transition hover:-translate-y-0.5 hover:border-brand-500/40"
        >
          <p className="text-xs font-medium text-ink/60">Top Match Score</p>
          <p className="mt-2.5 text-3xl font-extrabold tracking-tight text-ink">
            {topMatch ? `${topMatch.compatibility}%` : '--'}
          </p>
          <p className="mt-1.5 max-w-full truncate text-[11px] text-ink/50">
            {topMatch ? topMatch.name : 'Add skills to match'}
          </p>
        </button>
      </div>
    </div>
  )
}

function RecommendedPartners({ people, go, requestExchange, cancelRequest }) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-[15px] font-bold text-ink">Recommended Partners</h2>
          <p className="text-xs text-ink/55">Classmates ranked by mutual skill fit</p>
        </div>
        <button
          type="button"
          onClick={() => go('match')}
          className="inline-flex items-center gap-1 text-xs font-semibold text-link hover:underline"
        >
          See All <ArrowRight className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>

      {people.length === 0 ? (
        <div className="card-inner p-6 text-center text-sm text-ink/65">
          Add at least one skill you can teach and one you want to learn to see ranked matches.{' '}
          <button type="button" className="font-semibold text-link underline" onClick={() => go('offer')}>
            Add skills
          </button>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {people.map((p) => (
            <article key={p.id} className="card-inner flex flex-col gap-3 p-4 transition hover:border-brand-500/40">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => go('student', { id: p.id })}
                  className="shrink-0"
                  aria-label={`View ${p.name}'s profile`}
                >
                  <Avatar person={p} size="h-12 w-12" text="text-sm" dot />
                </button>
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => go('student', { id: p.id })}
                    className="truncate text-sm font-bold text-ink hover:text-link hover:underline"
                  >
                    {p.name}
                  </button>
                  <p className="truncate text-xs text-ink/55">
                    {p.course || 'LNU'} &bull; <span className="font-semibold text-emerald-600 dark:text-emerald-400">{p.compatibility}% fit</span>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {p.teach.slice(0, 3).map((s) => (
                  <span key={s.skill_id} className="chip">{s.name}</span>
                ))}
              </div>
              <div className="mt-auto flex items-center gap-2 pt-1">
                {p.request_sent ? (
                  <button
                    type="button"
                    className="btn-ghost !min-h-[36px] flex-1 !py-1.5 text-xs"
                    onClick={() => cancelRequest(p.pending_request_id, p.name)}
                  >
                    <Undo2 className="h-3.5 w-3.5" aria-hidden /> Cancel
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn !min-h-[36px] flex-1 !py-1.5 text-xs"
                    onClick={() => requestExchange(p.id, p.they_teach_me[0])}
                  >
                    <ArrowRightLeft className="h-3.5 w-3.5" aria-hidden /> Request Swap
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => go('student', { id: p.id })}
                  className="btn-ghost !min-h-[36px] !px-3 !py-1.5 text-xs"
                >
                  Profile
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

function ActivitiesWidget({ items }) {
  return (
    <section className="card flex min-h-[260px] flex-col p-5">
      <h2 className="text-[15px] font-bold text-ink">Recent Activities</h2>
      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center text-ink/45">
          <AlertCircle className="mb-2 h-7 w-7 stroke-[1.6]" aria-hidden />
          <p className="text-xs font-medium">No recent activities yet.</p>
        </div>
      ) : (
        <ul className="mt-4 space-y-3.5">
          {items.map((a) => {
            const { icon: Icon, cls } = ACTIVITY_ICON[a.icon] || ACTIVITY_ICON.bell
            return (
              <li key={a.id} className="flex items-start gap-3">
                <span className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${cls}`}>
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-medium leading-snug text-ink">{a.text}</p>
                  <p className="mt-0.5 text-[11px] text-ink/50">{a.time_ago}</p>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function CategoriesWidget({ items, go }) {
  return (
    <section className="card p-5">
      <h2 className="mb-4 text-[15px] font-bold text-ink">Skill Categories</h2>
      <ul className="space-y-3">
        {items.map((c) => {
          const st = CATEGORY_STYLE[c.name] || CATEGORY_STYLE.Others
          const Icon = st.icon
          return (
            <li key={c.name}>
              <button
                type="button"
                onClick={() => go('explore', { category: c.name })}
                className="group flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition hover:bg-surface-alt"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400">
                  <Icon className="h-4 w-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-ink group-hover:text-link">{c.name}</p>
                  <p className="text-[11px] text-ink/50">
                    {c.count} {c.count === 1 ? 'skill available' : 'skills available'}
                  </p>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink/30 transition group-hover:translate-x-0.5 group-hover:text-link" aria-hidden />
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

export default function Dashboard({ dash, go, requestExchange, cancelRequest }) {
  const user = dash.user
  const firstName = user.name.split(' ')[0]
  const topMatch = dash.recommended?.[0] || null

  return (
    <Reveal className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-[1fr_320px]">

        <div className="space-y-5">
          <GreetingBanner
            firstName={firstName}
            actions={
              <>
                <button
                  type="button"
                  onClick={() => go('explore')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/25"
                >
                  Explore Skills <ArrowRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => go('offer')}
                  className="inline-flex items-center gap-1.5 rounded-full bg-blue-500 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-400"
                >
                  Manage Skills
                </button>
              </>
            }
          />

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
            <StatCard
              icon={BookOpen}
              iconBg="bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400"
              label="Skills Offered"
              value={`${user.teach.length} skill/s`}
              sub="Teaching"
              onClick={() => go('offer')}
            />
            <StatCard
              icon={Lightbulb}
              iconBg="bg-orange-50 text-orange-500 dark:bg-orange-500/15 dark:text-orange-400"
              label="Learning Goals"
              value={`${user.learn.length} goal/s`}
              sub="Want to learn"
              onClick={() => go('offer', { mode: 'learn' })}
            />
            <StatCard
              icon={Clock}
              iconBg="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
              label="Pending Requests"
              value={dash.badges.requests}
              sub="Awaiting reply"
              onClick={() => go('requests')}
            />
            <StatCard
              icon={CheckCircle2}
              iconBg="bg-purple-50 text-purple-600 dark:bg-purple-500/15 dark:text-purple-400"
              label="Profile Progress"
              value={`${user.profile_progress}%`}
              sub="Completion"
              onClick={() => go('profile')}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ExchangeOverviewColumn user={user} topMatch={topMatch} go={go} />
            <ProfileUpdateStatus checklist={dash.checklist} go={go} />
          </div>

          <RecommendedPartners
            people={dash.recommended}
            go={go}
            requestExchange={requestExchange}
            cancelRequest={cancelRequest}
          />
        </div>

        <div className="space-y-5">
          {dash.upcoming_sessions?.length > 0 && (
            <section className="card p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">
                  <Calendar className="h-4 w-4 text-link" aria-hidden /> Upcoming Meetups
                </h2>
                <button
                  type="button"
                  onClick={() => go('requests', { tab: 'sessions' })}
                  className="text-xs font-semibold text-link hover:underline"
                >
                  View all
                </button>
              </div>
              <ul className="space-y-2.5">
                {dash.upcoming_sessions.slice(0, 3).map((s) => (
                  <li key={s.id} className="card-inner space-y-1 p-3 text-xs">
                    <p className="font-semibold text-ink">{s.partner_name}</p>
                    <p className="flex items-center gap-1 text-ink/70">
                      <Clock className="h-3.5 w-3.5 text-link" aria-hidden />
                      {formatSessionDateTime(s.session_date, s.session_time)}
                    </p>
                    <p className="flex items-center gap-1 text-ink/70">
                      <MapPin className="h-3.5 w-3.5 text-emerald-500" aria-hidden />
                      <span className="truncate">{s.location_name}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => go('requests', { tab: 'sessions' })}
                      className="pt-1 font-semibold text-link hover:underline"
                    >
                      Open Location Tracker &rarr;
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <ActivitiesWidget items={dash.activities} />
          <CategoriesWidget items={dash.categories} go={go} />
        </div>
      </div>
    </Reveal>
  )
}
