import { useCallback, useEffect, useState } from 'react'
import { CheckCircle2, AlertCircle } from 'lucide-react'
import { api, clearAuth, getRole, getToken } from './api.js'
import { navigate, useRoute } from './router.js'
import Sidebar, { BottomNav, MobileDrawer } from './components/Sidebar.jsx'
import TopBar from './components/TopBar.jsx'
import { ConfirmDialog, PageTitle, Spinner } from './components/ui.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Explore from './pages/Explore.jsx'
import OfferSkill from './pages/OfferSkill.jsx'
import FindMatch from './pages/FindMatch.jsx'
import Requests from './pages/Requests.jsx'
import Messages from './pages/Messages.jsx'
import Profile from './pages/Profile.jsx'
import StudentProfile from './pages/StudentProfile.jsx'
import Settings from './pages/Settings.jsx'
import TermsText from './pages/Terms.jsx'
import AdminDashboard from './pages/AdminDashboard.jsx'

function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle
        title="Terms and Conditions"
        hint="Platform rules, student privacy, and the single Creator-only administration policy."
      />
      <section className="card p-6">
        <TermsText />
      </section>
    </div>
  )
}

export default function App() {
  const [dash, setDash] = useState(null)
  const [adminData, setAdminData] = useState(null)
  const [auth, setAuth] = useState(() => (getToken() ? getRole() : null)) // null | 'student' | 'admin'
  const route = useRoute()
  const [toast, setToast] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [menuOpen, setMenuOpen] = useState(false)

  const go = useCallback((page, params = {}) => navigate(page, params), [])
  const notify = useCallback((text, ok = true) => {
    setToast({ text, ok, id: Date.now() })
  }, [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3500)
    return () => clearTimeout(t)
  }, [toast])

  const ask = useCallback((opts) => new Promise((resolve) => setConfirm({ ...opts, resolve })), [])
  const closeConfirm = (answer) => {
    confirm?.resolve(answer)
    setConfirm(null)
  }

  const refresh = useCallback(async () => {
    if (!auth) return
    try {
      if (auth === 'admin') {
        setAdminData(await api('/admin/overview'))
      } else {
        setDash(await api('/dashboard'))
      }
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        clearAuth()
        setAuth(null)
        setDash(null)
        setAdminData(null)
      }
    }
  }, [auth])

  useEffect(() => {
    if (auth) refresh()
  }, [auth, refresh])

  useEffect(() => {
    if (!auth) return
    const t = setInterval(() => {
      if (!document.hidden) refresh()
    }, 20000)
    return () => clearInterval(t)
  }, [auth, refresh])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [route.page, route.params.id])

  async function logout() {
    const isAdmin = auth === 'admin'
    const ok = await ask({
      title: isAdmin ? 'Log out of Creator Console?' : 'Log out?',
      message: isAdmin
        ? 'You will need your Creator credentials and Access Key to log back in.'
        : 'You can log back in any time with your username and password.',
      confirmLabel: 'Log out',
    })
    if (!ok) return
    try {
      await api(isAdmin ? '/auth/admin/logout' : '/auth/logout', { method: 'POST' })
    } catch { /* token may already be invalid */ }
    clearAuth()
    setDash(null)
    setAdminData(null)
    setAuth(null)
    navigate('dashboard', {}, { replace: true })
  }

  const requestExchange = useCallback(async (receiverId, skillWanted) => {
    try {
      await api('/requests', { method: 'POST', body: { receiver_id: receiverId, skill_wanted: skillWanted } })
      notify('Request sent! You will get a notice when they reply.')
      refresh()
      return true
    } catch (err) {
      notify(err.message, false)
      return false
    }
  }, [notify, refresh])

  const cancelRequest = useCallback(async (requestId, name) => {
    const ok = await ask({
      title: 'Cancel this request?',
      message: `${name ? `${name} will no longer see your request.` : 'The other student will no longer see your request.'} You can send a new one later if you change your mind.`,
      confirmLabel: 'Yes, cancel it',
      cancelLabel: 'Keep it',
      danger: true,
    })
    if (!ok) return false
    try {
      await api(`/requests/${requestId}/cancel`, { method: 'POST' })
      notify('Request cancelled.')
      refresh()
      return true
    } catch (err) {
      notify(err.message, false)
      return false
    }
  }, [ask, notify, refresh])

  if (!auth) {
    return (
      <Login
        onLogin={(role) => {
          setAuth(role)
          navigate(role === 'admin' ? 'admin-overview' : 'dashboard', {}, { replace: true })
        }}
      />
    )
  }

  const isAdmin = auth === 'admin'
  if (isAdmin && !adminData) {
    return <div className="flex min-h-screen items-center justify-center bg-page"><Spinner label="Loading Creator Console..." /></div>
  }
  if (!isAdmin && !dash) {
    return <div className="flex min-h-screen items-center justify-center bg-page"><Spinner label="Loading your dashboard..." /></div>
  }

  const { page, params } = route
  const currentUser = isAdmin ? adminData.admin : dash.user

  let content = null
  let activeNav = page
  if (isAdmin) {
    const adminPage = ['admin-overview', 'admin-users', 'admin-requests', 'admin-settings', 'terms'].includes(page)
      ? page
      : 'admin-overview'
    activeNav = adminPage
    content =
      adminPage === 'terms'
        ? <TermsPage />
        : <AdminDashboard page={adminPage} data={adminData} go={go} notify={notify} refresh={refresh} ask={ask} onLogout={logout} />
  } else {
    const studentPage = ['dashboard', 'explore', 'offer', 'match', 'requests', 'messages', 'profile', 'student', 'settings', 'terms'].includes(page)
      ? page
      : 'dashboard'
    activeNav = studentPage === 'student' && String(params.id) === String(dash.user.id) ? 'profile' : studentPage
    const shared = { go, notify, refresh, ask, requestExchange, cancelRequest, user: dash.user, params }
    const pages = {
      dashboard: <Dashboard dash={dash} {...shared} />,
      explore: <Explore {...shared} />,
      offer: <OfferSkill {...shared} />,
      match: <FindMatch {...shared} />,
      requests: <Requests {...shared} />,
      messages: <Messages {...shared} />,
      profile: <Profile dash={dash} {...shared} />,
      student: <StudentProfile {...shared} />,
      settings: <Settings {...shared} onLogout={logout} />,
      terms: <TermsPage />,
    }
    content = pages[studentPage]
  }

  const navProps = {
    page: activeNav,
    go,
    badges: isAdmin ? {} : dash.badges,
    onLogout: logout,
    user: currentUser,
    isAdmin,
  }

  return (
    <div className="min-h-screen pt-16 lg:pl-[256px]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[70] focus:rounded-lg focus:bg-surface focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <TopBar
        user={currentUser}
        unread={isAdmin ? 0 : dash.badges.notifications}
        go={go}
        onMenu={() => setMenuOpen(true)}
        onSearch={(q) => go('explore', { q })}
        isAdmin={isAdmin}
      />
      <Sidebar {...navProps} />
      <MobileDrawer open={menuOpen} onClose={() => setMenuOpen(false)} {...navProps} />

      <main
        id="main"
        className="pb-safe mx-auto max-w-[1440px] px-4 pt-5 sm:px-6 lg:px-7"
        key={activeNav === 'messages' || activeNav === 'requests' ? activeNav : activeNav + JSON.stringify(params)}
      >
        {content}
      </main>

      <BottomNav {...navProps} />

      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className={`fixed bottom-24 left-1/2 z-[70] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium text-white shadow-lift lg:bottom-6 ${
            toast.ok ? 'bg-emerald-600' : 'bg-red-600'
          }`}
        >
          {toast.ok ? <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> : <AlertCircle className="h-5 w-5 shrink-0" aria-hidden />}
          {toast.text}
        </div>
      )}

      {confirm && (
        <ConfirmDialog
          {...confirm}
          onConfirm={() => closeConfirm(true)}
          onCancel={() => closeConfirm(false)}
        />
      )}
    </div>
  )
}
