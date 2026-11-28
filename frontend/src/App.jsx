import { useEffect, useMemo, useState } from 'react'
import './App.css'

const API_BASE = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, '')
if (!API_BASE) {
  throw new Error('VITE_API_URL is required. Set it in frontend/.env or your hosting provider.')
}

async function request(path, { token, ...options } = {}) {
  const headers = { ...options.headers }

  if (options.body) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(`${API_BASE}${path}`, { ...options, headers })
  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    const error = new Error(payload.message || 'Something went wrong. Please try again.')
    error.status = response.status
    throw error
  }

  return payload
}

const iconPaths = {
  spark: 'M12 3l1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3z M19 14l1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14z',
  plus: 'M12 5v14M5 12h14',
  search: 'm20 20-4.3-4.3M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0z',
  grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  chart: 'M4 19V5m0 14h17M8 15l4-4 3 2 5-6',
  user: 'M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10z',
  arrow: 'M7 17 17 7M7 7h10v10',
  logout: 'M10 17l5-5-5-5M15 12H3M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6',
  edit: 'M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z',
  trash: 'M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m5 4v6m4-6v6',
  close: 'M18 6 6 18M6 6l12 12',
  check: 'm5 12 4 4L19 6',
  upvote: 'M12 19V5m-7 7 7-7 7 7',
  downvote: 'M12 5v14m7-7-7 7-7-7',
}

function Icon({ name, size = 18 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={iconPaths[name]} />
    </svg>
  )
}

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'V'
}

function formatDate(date) {
  if (!date) return 'Just now'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(date))
}

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('validea_token'))
  const [user, setUser] = useState(null)
  const [ideas, setIdeas] = useState([])
  const [sessionReady, setSessionReady] = useState(() => !localStorage.getItem('validea_token'))
  const [notice, setNotice] = useState('')
  const [noticeType, setNoticeType] = useState('success')
  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [dialog, setDialog] = useState(null)
  const [dashboard, setDashboard] = useState(null)
  const [dashboardLoading, setDashboardLoading] = useState(false)
  const [dashboardError, setDashboardError] = useState('')

  function showNotice(message, type = 'success') {
    setNotice(message)
    setNoticeType(type)
  }

  useEffect(() => {
    if (!token) {
      return undefined
    }

    let active = true

    async function loadWorkspace() {
      try {
        const [profile, ideaList] = await Promise.all([
          request('/auth/user', { token }),
          request('/ideas/all', { token }),
        ])

        if (active) {
          setUser({
            _id: profile.user._id,
            name: profile.user.name,
            email: profile.user.email,
          })
          setIdeas(ideaList.ideas || [])
        }
      } catch (error) {
        if (!active) return
        if (error.status === 401) {
          localStorage.removeItem('validea_token')
          setToken(null)
          setUser(null)
        } else {
          setNotice(error.message)
          setNoticeType('error')
        }
      } finally {
        if (active) setSessionReady(true)
      }
    }

    loadWorkspace()
    return () => {
      active = false
    }
  }, [token])

  useEffect(() => {
    if (!dialog) return undefined
    function handleEscape(event) {
      if (event.key === 'Escape') setDialog(null)
    }
    window.addEventListener('keydown', handleEscape)
    return () => window.removeEventListener('keydown', handleEscape)
  }, [dialog])

  async function openDashboard() {
    setFilter('analytics')
    setDashboardLoading(true)
    setDashboardError('')
    try {
      const payload = await request('/ideas/analytics/mine', { token })
      setDashboard(payload.stats)
    } catch (error) {
      setDashboardError(error.message)
    } finally {
      setDashboardLoading(false)
    }
  }

  const ownIdeas = useMemo(
    () => ideas.filter((idea) => (idea.user?._id || idea.user) === (user?._id || user?.id)),
    [ideas, user],
  )

  const visibleIdeas = useMemo(() => {
    const query = search.trim().toLowerCase()
    return ideas
      .filter((idea) => filter === 'all' || (idea.user?._id || idea.user) === (user?._id || user?.id))
      .filter((idea) => !query || `${idea.title} ${idea.description}`.toLowerCase().includes(query))
      .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
  }, [ideas, filter, search, user])

  async function handleAuth(mode, values) {
    setNotice('')
    try {
      const payload = await request(`/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify(values),
      })
      localStorage.setItem('validea_token', payload.token)
      setSessionReady(false)
      setToken(payload.token)
    } catch (error) {
      setNotice(error.message)
    }
  }

  function signOut() {
    localStorage.removeItem('validea_token')
    setToken(null)
    setUser(null)
    setIdeas([])
    setDialog(null)
    setNotice('')
    setSessionReady(true)
  }

  async function saveIdea({ title, description }, idea) {
    const isEditing = Boolean(idea)
    const payload = await request(isEditing ? `/ideas/${idea._id}` : '/ideas/create', {
      method: isEditing ? 'PUT' : 'POST',
      token,
      body: JSON.stringify({
        title,
        description,
      }),
    })

    if (isEditing) {
      setIdeas((current) => current.map((item) => (item._id === idea._id ? payload.idea : item)))
      showNotice('Your idea has been updated.')
    } else {
      setIdeas((current) => [payload.idea, ...current])
      showNotice('Your idea is out in the world.')
    }
    setDialog(null)
  }

  async function deleteIdea(idea) {
    if (!window.confirm(`Delete “${idea.title}”? This can’t be undone.`)) return

    await request(`/ideas/${idea._id}`, { method: 'DELETE', token })
    setIdeas((current) => current.filter((item) => item._id !== idea._id))
    setDialog(null)
    showNotice('Idea deleted.')
  }

  async function castVote(idea, vote) {
    const payload = await request(`/ideas/${idea._id}/vote`, {
      method: 'POST',
      token,
      body: JSON.stringify({ vote }),
    })

    setIdeas((current) => current.map((item) => (item._id === idea._id ? payload.idea : item)))
    setDialog((current) => (
      current?.type === 'detail' && current.idea?._id === idea._id
        ? { ...current, idea: payload.idea }
        : current
    ))
    return payload.idea
  }

  async function openIdea(idea) {
    setDialog({ type: 'detail', loading: true })
    try {
      const payload = await request(`/ideas/${idea._id}`, { token })
      setDialog({ type: 'detail', idea: payload.idea })
    } catch (error) {
      setDialog(null)
      showNotice(error.message, 'error')
    }
  }

  async function openIdeaStats(idea) {
    setDialog({ type: 'stats', loading: true })
    try {
      const payload = await request(`/ideas/${idea._id}/stats`, { token })
      setDialog({ type: 'stats', stats: payload.stats })
    } catch (error) {
      setDialog(null)
      showNotice(error.message, 'error')
    }
  }

  async function openCommunityStats() {
    setDialog({ type: 'stats', loading: true, community: true })
    try {
      const payload = await request('/ideas/analytics/community', { token })
      setDialog({ type: 'stats', stats: payload.stats, community: true })
    } catch (error) {
      setDialog(null)
      showNotice(error.message, 'error')
    }
  }

  if (!sessionReady) {
    return (
      <main className="loading-screen">
        <div className="brand-mark"><Icon name="spark" size={20} /></div>
        <span>Making room for your next big idea…</span>
      </main>
    )
  }

  if (!token) {
    return <AuthScreen notice={notice} onDismiss={() => setNotice('')} onSubmit={handleAuth} />
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Validea home">
          <span className="brand-mark"><Icon name="spark" size={20} /></span>
          <span>validea<span className="brand-period">.</span></span>
        </a>

        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Idea filters">
          <button className={`nav-item ${filter === 'all' ? 'is-active' : ''}`} onClick={() => setFilter('all')}>
            <Icon name="grid" />
            <span>All ideas</span>
            <span className="nav-count">{ideas.length}</span>
          </button>
          <button className={`nav-item ${filter === 'mine' ? 'is-active' : ''}`} onClick={() => setFilter('mine')}>
            <Icon name="user" />
            <span>My ideas</span>
            <span className="nav-count">{ownIdeas.length}</span>
          </button>
          <button className={`nav-item ${filter === 'analytics' ? 'is-active' : ''}`} onClick={openDashboard}>
            <Icon name="chart" />
            <span>Analytics</span>
          </button>
        </nav>

        <div className="sidebar-note">
          <span className="note-icon"><Icon name="spark" size={16} /></span>
          <p>Every great thing starts as a little idea.</p>
          <span className="note-caption">Keep yours somewhere safe.</span>
        </div>

        <div className="profile-block">
          <div className="avatar">{getInitials(user?.name)}</div>
          <div className="profile-copy">
            <strong>{user?.name || 'Your account'}</strong>
            <span>{user?.email}</span>
          </div>
          <button className="icon-button signout-button" onClick={signOut} aria-label="Sign out" title="Sign out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{filter === 'analytics' ? 'Analytics' : filter === 'mine' ? 'My ideas' : 'All ideas'}</strong></div>
          <div className="topbar-right">
            <span className="topbar-date">{new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(new Date())}</span>
            <div className="avatar avatar-small">{getInitials(user?.name)}</div>
          </div>
        </header>

        <section className="content-wrap">
          <div className="welcome-row">
            <div>
              <p className="eyebrow"><span className="eyebrow-dot" /> {filter === 'analytics' ? 'YOUR IDEA ANALYTICS' : 'YOUR IDEA SPACE'}</p>
              <h1>{filter === 'analytics' ? <>Your ideas, <span>at a glance.</span></> : <>A place for <span>what’s next.</span></>}</h1>
              <p className="welcome-subtitle">{filter === 'analytics' ? 'See how the community is responding to your ideas.' : 'Catch your thoughts, shape them into something real.'}</p>
            </div>
            <button className="button button-primary" onClick={() => setDialog({ type: 'editor' })}>
              <Icon name="plus" size={18} />
              New idea
            </button>
          </div>

          {filter !== 'analytics' && (
            <div className="stats-row" aria-label="Idea statistics">
              <div className="stat-card">
                <span className="stat-label">Ideas in the space</span>
                <strong>{ideas.length.toString().padStart(2, '0')}</strong>
                <span className="stat-foot"><span className="stat-spark">✳</span> A growing collection</span>
              </div>
              <div className="stat-card">
                <span className="stat-label">Created by you</span>
                <strong>{ownIdeas.length.toString().padStart(2, '0')}</strong>
                <span className="stat-foot"><span className="stat-spark">✳</span> Your ideas, your way</span>
              </div>
              <div className="stat-card stat-card-accent">
                <span className="stat-label">Your next idea</span>
                <strong className="stat-quote">“What if…?”</strong>
                <span className="stat-foot">It only takes one to begin.</span>
                <span className="stat-orbit orbit-one" />
                <span className="stat-orbit orbit-two" />
              </div>
            </div>
          )}

          {notice && (
            <div className={`notice ${noticeType === 'error' ? 'notice-error' : ''}`} role={noticeType === 'error' ? 'alert' : 'status'}>
              <span><Icon name={noticeType === 'error' ? 'close' : 'check'} size={16} /> {notice}</span>
              <button onClick={() => setNotice('')} aria-label="Dismiss message"><Icon name="close" size={16} /></button>
            </div>
          )}

          {filter === 'analytics' ? (
            <StatsDashboard stats={dashboard} loading={dashboardLoading} error={dashboardError} dashboard onOpenIdea={openIdeaStats} />
          ) : <section className="ideas-section">
            <div className="section-heading">
              <div>
                <h2>{filter === 'mine' ? 'Your ideas' : 'The idea board'} <span className="heading-count">{visibleIdeas.length}</span></h2>
                <p>{filter === 'mine' ? 'All the thoughts you’ve saved so far.' : 'A little inspiration from everyone.'}</p>
              </div>
              <div className="section-tools">
                {filter === 'all' && (
                  <button className="button button-secondary community-stats-button" onClick={openCommunityStats}>
                    <Icon name="chart" size={15} /> Community stats
                  </button>
                )}
                <label className="search-field">
                  <Icon name="search" size={17} />
                  <input
                    type="search"
                    placeholder="Find an idea..."
                    aria-label="Search ideas"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                  {search && <button onClick={() => setSearch('')} aria-label="Clear search"><Icon name="close" size={14} /></button>}
                </label>
              </div>
            </div>

            {visibleIdeas.length > 0 ? (
              <div className="idea-grid">
                {visibleIdeas.map((idea, index) => (
                  <article className={`idea-card idea-card-${index % 4}`} key={idea._id}>
                    <div className="idea-card-top">
                      <span className="idea-marker"><Icon name="spark" size={15} /></span>
                      <button className="icon-button card-open" onClick={() => openIdea(idea)} aria-label={`Open ${idea.title}`} title="Open idea">
                        <Icon name="arrow" size={17} />
                      </button>
                    </div>
                    <button className="idea-title-button" onClick={() => openIdea(idea)}>
                      <h3>{idea.title}</h3>
                    </button>
                    <p className="idea-description">{idea.description}</p>
                    <VoteControls idea={idea} onVote={castVote} compact />
                    <div className="idea-card-footer">
                      <div className="idea-author">
                        <span className="mini-avatar">{getInitials(idea.user?.name || ((idea.user?._id || idea.user) === (user?._id || user?.id) ? user?.name : 'Validea member'))}</span>
                        <span>{idea.user?.name || ((idea.user?._id || idea.user) === (user?._id || user?.id) ? 'You' : 'Validea member')}</span>
                      </div>
                      <time dateTime={idea.updatedAt || idea.createdAt}>{formatDate(idea.updatedAt || idea.createdAt)}</time>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-illustration"><Icon name="spark" size={25} /></div>
                <h3>{search ? 'Nothing found just yet.' : filter === 'mine' ? 'Your page is still blank.' : 'The board is wide open.'}</h3>
                <p>{search ? 'Try another search, or clear the search field.' : 'Start with that thought you can’t stop thinking about.'}</p>
                {!search && (
                  <button className="button button-secondary" onClick={() => setDialog({ type: 'editor' })}>
                    <Icon name="plus" size={17} /> Add your first idea
                  </button>
                )}
              </div>
            )}
          </section>}

          <footer className="page-footer"><span>Made for the ideas you haven’t had yet.</span><span>VALIDEA <span className="brand-period">✳</span></span></footer>
        </section>
      </main>

      {dialog?.type === 'editor' && (
        <IdeaEditor
          idea={dialog.idea}
          onClose={() => setDialog(null)}
          onSave={saveIdea}
        />
      )}
      {dialog?.type === 'detail' && (
        <IdeaDetail
          idea={dialog.idea}
          loading={dialog.loading}
          onClose={() => setDialog(null)}
          onEdit={(idea) => setDialog({ type: 'editor', idea })}
          onDelete={deleteIdea}
          onVote={castVote}
          onStats={openIdeaStats}
          currentUserId={user?._id || user?.id}
        />
      )}
      {dialog?.type === 'stats' && (
        <StatsDialog
          stats={dialog.stats}
          loading={dialog.loading}
          community={dialog.community}
          onOpenIdea={openIdeaStats}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  )
}

function AuthScreen({ notice, onDismiss, onSubmit }) {
  const [mode, setMode] = useState('login')
  const [busy, setBusy] = useState(false)
  const isSignup = mode === 'signup'

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    const formData = new FormData(event.currentTarget)
    const values = Object.fromEntries(formData.entries())
    if (!isSignup) delete values.name

    try {
      await onSubmit(mode, values)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-left">
        <a className="brand auth-brand" href="#" aria-label="Validea home">
          <span className="brand-mark"><Icon name="spark" size={20} /></span>
          <span>validea<span className="brand-period">.</span></span>
        </a>
        <div className="auth-art">
          <div className="art-glow" />
          <div className="art-orbit art-orbit-a" />
          <div className="art-orbit art-orbit-b" />
          <div className="art-star star-a">✳</div>
          <div className="art-star star-b">✳</div>
          <div className="art-note art-note-main"><span className="note-topline">A THOUGHT, FOR LATER</span><strong>What if we made<br />the ordinary<br /><em>extraordinary?</em></strong><span className="note-scribble">keep exploring <span>↗</span></span></div>
          <div className="art-note art-note-small"><span className="tiny-spark">✦</span><span>good things<br />start small</span></div>
          <div className="art-dot art-dot-one" /><div className="art-dot art-dot-two" /><div className="art-dot art-dot-three" />
        </div>
        <div className="auth-quote">
          <span className="quote-mark">“</span>
          <p>Ideas are easy to lose.<br /><strong>Give yours a place to grow.</strong></p>
          <span className="quote-byline">A LITTLE SPACE FOR BIG THINKING</span>
        </div>
        <div className="auth-left-footer"><span>MAKE SOMETHING OF A THOUGHT</span><span>01 — 01</span></div>
      </div>

      <div className="auth-right">
        <div className="auth-mobile-brand"><a className="brand" href="#"><span className="brand-mark"><Icon name="spark" size={20} /></span><span>validea<span className="brand-period">.</span></span></a></div>
        <div className="auth-form-wrap">
          <div className="auth-kicker"><span className="eyebrow-dot" /> YOUR IDEAS, ALL IN ONE PLACE</div>
          <h1>{isSignup ? 'Start with an idea.' : 'Welcome back.'}</h1>
          <p className="auth-description">{isSignup ? 'Create your space and save the thoughts worth chasing.' : 'Pick up right where your imagination left off.'}</p>

          <div className="auth-tabs" role="tablist" aria-label="Account options">
            <button className={mode === 'login' ? 'selected' : ''} onClick={() => { setMode('login'); onDismiss() }} role="tab" aria-selected={mode === 'login'}>Sign in</button>
            <button className={mode === 'signup' ? 'selected' : ''} onClick={() => { setMode('signup'); onDismiss() }} role="tab" aria-selected={mode === 'signup'}>Create account</button>
          </div>

          {notice && <div className="auth-error" role="alert"><span>{notice}</span><button onClick={onDismiss} aria-label="Dismiss error"><Icon name="close" size={15} /></button></div>}

          <form className="auth-form" onSubmit={submit}>
            {isSignup && (
              <label className="form-field">
                <span>Your name</span>
                <input name="name" type="text" placeholder="How should we call you?" autoComplete="name" maxLength="80" required />
              </label>
            )}
            <label className="form-field">
              <span>Email address</span>
              <input name="email" type="email" placeholder="you@example.com" autoComplete="email" required />
            </label>
            <label className="form-field">
              <span>Password</span>
              <input name="password" type="password" placeholder={isSignup ? 'At least 6 characters' : 'Enter your password'} autoComplete={isSignup ? 'new-password' : 'current-password'} minLength={isSignup ? 6 : undefined} required />
            </label>
            {isSignup && (
              <>
                <div className="form-row">
                  <label className="form-field">
                    <span>Age</span>
                    <input name="age" type="number" placeholder="Your age" min="1" max="120" required />
                  </label>
                  <label className="form-field">
                    <span>Gender</span>
                    <select name="gender" defaultValue="" required>
                      <option value="" disabled>Select one</option>
                      <option>Woman</option><option>Man</option><option>Non-binary</option><option>Prefer not to say</option><option>Self-describe</option>
                    </select>
                  </label>
                </div>
                <label className="form-field">
                  <span>Location</span>
                  <input name="location" type="text" placeholder="City, country" autoComplete="address-level2" maxLength="120" required />
                </label>
              </>
            )}
            <button className="button button-primary auth-submit" type="submit" disabled={busy}>
              {busy ? 'One moment…' : isSignup ? 'Create your space' : 'Sign in to your space'}
              {!busy && <Icon name="arrow" size={17} />}
            </button>
          </form>

          <p className="auth-legal">{isSignup
            ? 'Your age, location, and gender may appear in aggregated idea statistics. Individual voter profiles are never shown.'
            : 'By continuing, you agree to keep dreaming up good things.'}</p>
        </div>
        <div className="auth-right-footer"><span>VALIDEA © 2025</span><span>THINK IT. KEEP IT.</span></div>
      </div>
    </main>
  )
}

function IdeaEditor({ idea, onClose, onSave }) {
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const editing = Boolean(idea)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    const values = Object.fromEntries(new FormData(event.currentTarget).entries())
    try {
      await onSave(values, idea)
    } catch (error) {
      setErrorMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal editor-modal" role="dialog" aria-modal="true" aria-labelledby="editor-heading">
        <div className="modal-topline"><span className="modal-kicker"><Icon name="spark" size={15} /> A THOUGHT TAKES SHAPE</span><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button></div>
        <h2 id="editor-heading">{editing ? 'Keep shaping it.' : 'What’s on your mind?'}</h2>
        <p className="modal-intro">{editing ? 'Good ideas are allowed to change.' : 'Big, small, half-formed — it all belongs here.'}</p>
        {errorMessage && <div className="editor-error" role="alert">{errorMessage}</div>}
        <form className="editor-form" onSubmit={submit}>
          <label className="form-field">
            <span>Give it a name</span>
            <input name="title" type="text" placeholder="The one thing you keep thinking about…" maxLength="120" defaultValue={idea?.title || ''} required autoFocus />
          </label>
          <label className="form-field">
            <span>Tell us a little more</span>
            <textarea name="description" rows="5" placeholder="Let the thought out. You can figure out the details later." maxLength="2000" defaultValue={idea?.description || ''} required />
          </label>
          <div className="modal-actions">
            <button className="button button-quiet" type="button" onClick={onClose}>Cancel</button>
            <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Save this idea'} {!busy && <Icon name="arrow" size={16} />}</button>
          </div>
        </form>
      </section>
    </div>
  )
}

function VoteControls({ idea, onVote, compact = false }) {
  const [busy, setBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function submitVote(vote) {
    setBusy(true)
    setErrorMessage('')
    try {
      await onVote(idea, vote)
    } catch (error) {
      setErrorMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`vote-control-wrap ${compact ? 'vote-control-wrap-compact' : ''}`}>
      <div className="vote-controls" role="group" aria-label={`Vote on ${idea.title}`}>
        <button
          className={`vote-button vote-up ${idea.myVote === 'up' ? 'is-selected' : ''}`}
          type="button"
          aria-label={`${idea.myVote === 'up' ? 'Remove upvote' : 'Upvote'} (${idea.upvotes || 0})`}
          aria-pressed={idea.myVote === 'up'}
          disabled={busy}
          onClick={() => submitVote('up')}
        >
          <Icon name="upvote" size={15} />
          <span>{idea.upvotes || 0}</span>
          {!compact && <span className="vote-label">Upvote</span>}
        </button>
        <button
          className={`vote-button vote-down ${idea.myVote === 'down' ? 'is-selected' : ''}`}
          type="button"
          aria-label={`${idea.myVote === 'down' ? 'Remove downvote' : 'Downvote'} (${idea.downvotes || 0})`}
          aria-pressed={idea.myVote === 'down'}
          disabled={busy}
          onClick={() => submitVote('down')}
        >
          <Icon name="downvote" size={15} />
          <span>{idea.downvotes || 0}</span>
          {!compact && <span className="vote-label">Downvote</span>}
        </button>
      </div>
      {errorMessage && <span className="vote-error" role="alert">{errorMessage}</span>}
    </div>
  )
}

function IdeaDetail({ idea, loading, onClose, onEdit, onDelete, onVote, onStats, currentUserId }) {
  const [errorMessage, setErrorMessage] = useState('')
  const ownerId = idea?.user?._id || idea?.user
  const isOwner = ownerId === currentUserId

  async function handleDelete() {
    try {
      await onDelete(idea)
    } catch (error) {
      setErrorMessage(error.message)
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal detail-modal" role="dialog" aria-modal="true" aria-labelledby="detail-heading">
        <div className="modal-topline"><span className="modal-kicker"><Icon name="spark" size={15} /> IDEA BOARD</span><button className="icon-button" onClick={onClose} aria-label="Close"><Icon name="close" /></button></div>
        {loading ? (
          <div className="detail-loading">Opening this idea…</div>
        ) : idea && (
          <>
            <div className="detail-marker"><Icon name="spark" size={18} /></div>
            <h2 id="detail-heading">{idea.title}</h2>
            <p className="detail-description">{idea.description}</p>
            <VoteControls idea={idea} onVote={onVote} />
            <div className="detail-meta">
              <span className="mini-avatar">{getInitials(idea.user?.name || 'V')}</span>
              <span><strong>{idea.user?.name || 'Validea member'}</strong><small>Added {formatDate(idea.createdAt)}</small></span>
              {idea.updatedAt && idea.updatedAt !== idea.createdAt && <span className="detail-updated">Updated {formatDate(idea.updatedAt)}</span>}
            </div>
            <button className="button button-secondary detail-stats-button" onClick={() => onStats(idea)}>
              <Icon name="chart" size={16} /> View stats
            </button>
            {errorMessage && <div className="editor-error detail-error" role="alert">{errorMessage}</div>}
            {isOwner && (
              <div className="modal-actions detail-actions">
                <button className="button button-danger" onClick={handleDelete}><Icon name="trash" size={16} /> Delete</button>
                <button className="button button-primary" onClick={() => onEdit(idea)}><Icon name="edit" size={16} /> Edit idea</button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}

function MetricCard({ label, value, note }) {
  return (
    <article className="analytics-metric">
      <span>{label}</span>
      <strong>{value.toLocaleString()}</strong>
      <small>{note}</small>
    </article>
  )
}

function VoteDonut({ upvotes, downvotes, totalVotes }) {
  const upPercent = totalVotes ? Math.round((upvotes / totalVotes) * 100) : 0
  const chartStyle = totalVotes
    ? { background: `conic-gradient(#765eb4 0 ${upPercent}%, #e89483 ${upPercent}% 100%)` }
    : { background: '#efede9' }

  return (
    <div className="vote-chart">
      <div className="vote-donut" style={chartStyle} role="img" aria-label={`${upvotes} upvotes and ${downvotes} downvotes`}>
        <span><strong>{totalVotes}</strong><small>votes</small></span>
      </div>
      <div className="vote-legend">
        <span><i className="legend-up" />Upvotes<strong>{upvotes}</strong></span>
        <span><i className="legend-down" />Downvotes<strong>{downvotes}</strong></span>
      </div>
    </div>
  )
}

function DemographicCard({ title, upGroups, downGroups, minimumSampleSize }) {
  const upCounts = new Map(upGroups.map((group) => [group.label, group.count]))
  const downCounts = new Map(downGroups.map((group) => [group.label, group.count]))
  const labels = [...new Set([...upCounts.keys(), ...downCounts.keys()])]
  const maxCount = Math.max(...[...upCounts.values(), ...downCounts.values()], 1)
  return (
    <article className="demographic-card">
      <h3>{title}</h3>
      {labels.length ? (
        <ul>
          {labels.map((label) => {
            const upCount = upCounts.get(label) || 0
            const downCount = downCounts.get(label) || 0
            return (
            <li key={label}>
              <span className="demographic-label">{label}</span>
              <span className="demographic-split">
                <i className="demographic-track"><b className="demographic-up-fill" style={{ width: `${(upCount / maxCount) * 100}%` }} /></i>
                <i className="demographic-track"><b className="demographic-down-fill" style={{ width: `${(downCount / maxCount) * 100}%` }} /></i>
              </span>
              <span className="demographic-counts"><b>↑ {upCount}</b><b>↓ {downCount}</b></span>
            </li>
            )
          })}
        </ul>
      ) : <p className="analytics-empty-copy">Each vote group needs {minimumSampleSize} voters.</p>}
    </article>
  )
}

function StatsDashboard({ stats, loading, error, dashboard = false, community = false, onOpenIdea }) {
  if (loading) {
    return <div className="analytics-state" role="status">Gathering your idea insights…</div>
  }
  if (error) {
    return <div className="analytics-state analytics-error" role="alert">{error}</div>
  }
  if (!stats) {
    return <div className="analytics-state">Analytics aren’t available right now.</div>
  }

  const showIdeas = dashboard || community
  const title = dashboard ? 'Your idea portfolio' : community ? 'Community overview' : stats.idea?.title || 'Idea stats'
  const demographics = stats.demographics
  const subtitle = dashboard
    ? `${stats.ideaCount} ${stats.ideaCount === 1 ? 'idea' : 'ideas'} · ${stats.totalVotes} votes from ${stats.uniqueVoters} people`
    : community ? `${stats.ideaCount} public ideas · ${stats.totalVotes} votes from ${stats.uniqueVoters} people`
      : stats.isOwner ? 'Your idea performance and community response.' : 'A community snapshot for this public idea.'

  return (
    <section className="analytics-dashboard" aria-label={dashboard ? 'Your analytics dashboard' : community ? 'Community analytics' : 'Idea analytics'}>
      <div className="analytics-heading">
        <div>
          <p className="eyebrow"><span className="eyebrow-dot" /> {community ? 'PUBLIC COMMUNITY OVERVIEW' : dashboard || stats.isOwner ? 'PRIVATE DASHBOARD' : 'PUBLIC SNAPSHOT'}</p>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
      </div>

      <div className="analytics-metrics">
        <MetricCard label="Total votes" value={stats.totalVotes} note={showIdeas ? 'Across all ideas' : 'Across this idea'} />
        <MetricCard label="Upvotes" value={stats.upvotes} note="Positive votes" />
        <MetricCard label="Downvotes" value={stats.downvotes} note="Negative votes" />
        {showIdeas && <MetricCard label={community ? 'Public ideas' : 'Your ideas'} value={stats.ideaCount} note={community ? 'Ideas on the public board' : 'Ideas you’ve shared'} />}
      </div>

      <div className="analytics-panels">
        <article className="analytics-panel vote-panel">
          <div className="analytics-panel-heading"><h3>Vote sentiment</h3><span>All-time</span></div>
          <VoteDonut upvotes={stats.upvotes} downvotes={stats.downvotes} totalVotes={stats.totalVotes} />
        </article>
        <div className="demographic-panel">
          <div className="analytics-panel-heading demographic-heading"><h3>Who’s weighing in?</h3></div>
          {demographics.available ? (
            <>
              <div className="demographic-legend"><span><i className="legend-up" /> Upvotes</span><span><i className="legend-down" /> Downvotes</span></div>
              <div className="demographic-grid">
                <DemographicCard title="Age" upGroups={demographics.upvotes.ageBands} downGroups={demographics.downvotes.ageBands} minimumSampleSize={demographics.minimumSampleSize} />
                <DemographicCard title="Location" upGroups={demographics.upvotes.locations} downGroups={demographics.downvotes.locations} minimumSampleSize={demographics.minimumSampleSize} />
                <DemographicCard title="Gender" upGroups={demographics.upvotes.genders} downGroups={demographics.downvotes.genders} minimumSampleSize={demographics.minimumSampleSize} />
              </div>
            </>
          ) : (
            <div className="privacy-note">
              Demographic charts appear after {demographics.minimumSampleSize} unique voters. Each upvote or downvote group needs {demographics.minimumSampleSize} voters; groups under 3 are combined as “Other”.
            </div>
          )}
        </div>
      </div>

      {showIdeas && (
        <article className="analytics-panel idea-performance">
          <div className="analytics-panel-heading"><h3>{community ? 'Public idea performance' : 'Idea performance'}</h3><span>{stats.ideas.length} ideas</span></div>
          {stats.ideas.length ? (
            <div className="performance-list">
              {stats.ideas.map((idea) => (
                <div className="performance-row" key={idea._id}>
                  <div className="performance-copy"><strong>{idea.title}</strong><span>{idea.totalVotes} total votes</span></div>
                  <div className="performance-votes"><span className="performance-up">↑ {idea.upvotes}</span><span className="performance-down">↓ {idea.downvotes}</span></div>
                  <button className="button button-secondary" onClick={() => onOpenIdea({ _id: idea._id })}>View stats</button>
                </div>
              ))}
            </div>
          ) : <p className="analytics-empty-copy">{community ? 'There are no public ideas to show yet.' : 'Your ideas will show up here once you’ve added them.'}</p>}
        </article>
      )}
      <p className="analytics-privacy">Demographics use unique voters and are aggregated from profile information. Each vote-type breakdown needs 5+ voters; smaller groups are combined as “Other”. Individual profiles are never shown.</p>
    </section>
  )
}

function StatsDialog({ stats, loading, community = false, onOpenIdea, onClose }) {
  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="modal stats-modal" role="dialog" aria-modal="true" aria-labelledby="stats-heading">
        <div className="modal-topline">
          <span className="modal-kicker"><Icon name="chart" size={15} /> IDEA ANALYTICS</span>
          <button className="icon-button" onClick={onClose} aria-label="Close stats"><Icon name="close" /></button>
        </div>
        <h2 className="visually-hidden" id="stats-heading">Idea analytics</h2>
        <StatsDashboard stats={stats} loading={loading} community={community} onOpenIdea={onOpenIdea} />
      </section>
    </div>
  )
}

export default App
