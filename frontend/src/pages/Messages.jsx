import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, MessageSquare, PenSquare, Send } from 'lucide-react'
import { api } from '../api.js'
import { Avatar, Empty, Modal, PageTitle, Spinner } from '../components/ui.jsx'

const time = (iso) => { try { return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) } catch { return '' } }
const day = (iso) => { try { return new Date(iso).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }) } catch { return '' } }

/* Pick anyone to start a new conversation with (best partners first). */
function NewChat({ onPick, onClose }) {
  const [people, setPeople] = useState(null)
  const [q, setQ] = useState('')
  useEffect(() => { api('/matches').then(setPeople).catch(() => setPeople([])) }, [])
  const shown = (people || []).filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
  return (
    <Modal title="Start a new chat" onClose={onClose}>
      <input className="input mb-3" type="search" placeholder="Type a name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search classmates" autoFocus />
      {!people && <Spinner />}
      {people && shown.length === 0 && <p className="p-4 text-center text-sm text-ink/60">Nobody found with that name.</p>}
      <ul className="max-h-[50vh] space-y-1 overflow-y-auto">
        {shown.map((p) => (
          <li key={p.id}>
            <button onClick={() => onPick(p.id)} className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left hover:bg-brand-50">
              <Avatar person={p} size="h-10 w-10" text="text-sm" dot />
              <span className="min-w-0 flex-1"><span className="block font-medium">{p.name}</span><span className="block truncate text-xs text-ink/60">{p.course} &bull; teaches {p.teach.map((s) => s.name).slice(0, 2).join(', ') || 'no skills yet'}</span></span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  )
}

export default function Messages({ refresh, notify, params, go }) {
  const partnerId = params.with ? Number(params.with) : null       // kept in the address bar, so a refresh reopens the same chat
  const [threads, setThreads] = useState(null)
  const [chat, setChat] = useState(null)                           // { partner, messages }
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [picker, setPicker] = useState(false)
  const bottom = useRef(null), input = useRef(null)

  const loadThreads = () => api('/messages').then(setThreads).catch(() => setThreads((t) => t || []))
  const loadChat = (id) => api(`/messages/${id}`).then((c) => { setChat(c); return c })

  useEffect(() => { loadThreads() }, [])
  useEffect(() => {
    if (!partnerId) { setChat(null); return }
    setChat(null)
    loadChat(partnerId).then(() => { loadThreads(); refresh() }).catch((err) => { notify(err.message, false); go('messages') })
  }, [partnerId])
  useEffect(() => {                                                // check for new messages every few seconds
    const t = setInterval(() => {
      if (document.hidden) return
      loadThreads()
      if (partnerId) loadChat(partnerId).catch(() => {})
    }, 5000)
    return () => clearInterval(t)
  }, [partnerId])
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }) }, [chat?.messages.length])

  async function send(e) {
    e.preventDefault()
    const text = body.trim()
    if (!text || sending) return
    setSending(true)
    try {
      setChat(await api('/messages', { method: 'POST', body: { receiver_id: partnerId, body: text } }))
      setBody(''); loadThreads(); refresh()
      input.current?.focus()
    } catch (err) { notify(err.message, false) } finally { setSending(false) }
  }

  const list = (
    <div className={`${partnerId ? 'hidden md:block' : ''}`}>
      {!threads && <Spinner />}
      {threads && threads.length === 0 && (
        <Empty icon={MessageSquare} title="No chats yet" action={<button className="btn" onClick={() => setPicker(true)}><PenSquare className="h-4 w-4" /> Start a chat</button>}>
          Say hello to a classmate to plan your first skill swap.
        </Empty>
      )}
      <ul className="space-y-2">
        {threads?.map((t) => (
          <li key={t.partner_id}>
            <button onClick={() => go('messages', { with: t.partner_id })}
              className={`card flex w-full items-center gap-3 p-3 text-left transition hover:shadow-lift ${partnerId === t.partner_id ? 'ring-2 ring-brand-500' : ''}`}>
              <Avatar person={t.partner} size="h-12 w-12" text="text-sm" dot />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2"><span className={`truncate ${t.unread ? 'font-bold' : 'font-medium'}`}>{t.partner.name}</span><span className="shrink-0 text-xs text-ink/50">{day(t.date)}</span></span>
                <span className={`block truncate text-sm ${t.unread ? 'text-ink' : 'text-ink/60'}`}>{t.last}</span>
              </span>
              {t.unread > 0 && <span className="rounded-full bg-red-500 px-2 text-xs font-semibold text-white">{t.unread}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )

  let lastDay = ''
  const conversation = partnerId ? (
    <section className="card flex h-[calc(100dvh-12.5rem)] min-h-[380px] flex-col overflow-hidden lg:h-[calc(100dvh-11rem)]">
      <header className="flex items-center gap-3 border-b border-brand-100 p-3">
        <button className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-brand-50 md:hidden" onClick={() => go('messages')} aria-label="Back to all chats"><ArrowLeft className="h-5 w-5" /></button>
        {chat && (
          <button onClick={() => go('student', { id: chat.partner.id })} className="flex min-w-0 items-center gap-3 text-left" title="View profile">
            <Avatar person={chat.partner} size="h-10 w-10" text="text-sm" dot />
            <span className="min-w-0"><span className="block truncate font-semibold hover:underline">{chat.partner.name}</span>
              <span className="block text-xs text-ink/60">{chat.partner.online ? 'Online now' : chat.partner.course || 'LNU student'} &bull; tap to view profile</span></span>
          </button>
        )}
      </header>
      <div className="flex-1 space-y-2 overflow-y-auto p-4" aria-live="polite">
        {!chat && <Spinner />}
        {chat && chat.messages.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center text-center text-sm text-ink/60">
            <Avatar person={chat.partner} size="h-16 w-16" />
            <p className="mt-3 font-medium text-ink">Start your conversation with {chat.partner.name.split(' ')[0]}</p>
            <p className="mt-1 max-w-xs">Introduce yourself and suggest a time and place to meet on campus.</p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {['Hi! I saw your profile. Want to swap skills?', 'When are you free this week?'].map((s) => (
                <button key={s} className="chip !px-3 !py-2 !text-sm" onClick={() => { setBody(s); input.current?.focus() }}>{s}</button>
              ))}
            </div>
          </div>
        )}
        {chat?.messages.map((m) => {
          const d = day(m.date), showDay = d !== lastDay
          lastDay = d
          return (
            <div key={m.id}>
              {showDay && <p className="my-3 text-center text-xs font-medium text-ink/50">{d}</p>}
              <div className={`flex ${m.mine ? 'justify-end' : 'justify-start'}`}>
                <p className={`max-w-[80%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2 text-[15px] ${m.mine ? 'rounded-br-md bg-brand text-white' : 'rounded-bl-md bg-brand-100 text-ink'}`}>
                  {m.body}<span className={`ml-2 align-bottom text-[10px] ${m.mine ? 'text-white/70' : 'text-ink/50'}`}>{time(m.date)}</span>
                </p>
              </div>
            </div>
          )
        })}
        <div ref={bottom} />
      </div>
      <form onSubmit={send} className="flex gap-2 border-t border-brand-100 p-3">
        <input ref={input} className="input" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Type your message..." aria-label="Message" maxLength={2000} disabled={!chat} />
        <button className="btn !px-4" aria-label="Send message" disabled={!body.trim() || sending}><Send className="h-4 w-4" /><span className="hidden sm:inline">Send</span></button>
      </form>
    </section>
  ) : (
    <div className="card hidden h-[calc(100dvh-11rem)] min-h-[380px] flex-col items-center justify-center p-8 text-center md:flex">
      <MessageSquare className="h-12 w-12 text-ink/25" aria-hidden />
      <p className="mt-3 font-medium">Choose a chat on the left</p>
      <p className="text-sm text-ink/60">or start a new one.</p>
    </div>
  )

  return (
    <div>
      <div className={partnerId ? 'hidden md:block' : ''}>
        <PageTitle title="Messages" hint="Plan your sessions with your swap partners."
          action={<button className="btn" onClick={() => setPicker(true)}><PenSquare className="h-4 w-4" aria-hidden /> New chat</button>} />
      </div>
      <div className="grid gap-4 md:grid-cols-[320px_1fr]">
        {list}
        {conversation}
      </div>
      {picker && <NewChat onClose={() => setPicker(false)} onPick={(id) => { setPicker(false); go('messages', { with: id }) }} />}
    </div>
  )
}
