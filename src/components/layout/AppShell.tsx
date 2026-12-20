import { useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../../app/useAuth.ts'
import { Header } from './Header.tsx'
import { Sidebar } from './Sidebar.tsx'

export function AppShell() {
  const { loading, authenticated, user, error, login, logout, loggingOut } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)

  useEffect(() => {
    if (!drawerOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [drawerOpen])

  if (loading) {
    return <main className="auth-gate" aria-busy="true"><section className="auth-card"><span className="brand-mark" aria-hidden="true">✓</span><h1>Personal Core</h1><p>Checking your session…</p></section></main>
  }

  if (!authenticated || !user) {
    return (
      <main className="auth-gate">
        <section className="auth-card">
          <span className="brand-mark" aria-hidden="true">✓</span>
          <p className="auth-eyebrow">Personal workspace</p>
          <h1>Sign in to Personal Core</h1>
          <p>Continue with your authorized GitHub account to open your workspace.</p>
          {error && <p className="auth-message" role="alert">{error}</p>}
          <button className="auth-login-button" type="button" onClick={login}>Continue with GitHub</button>
        </section>
      </main>
    )
  }

  return (
    <div className={`app-shell${collapsed ? ' app-shell--collapsed' : ''}`}>
      <Sidebar collapsed={collapsed} drawerOpen={drawerOpen} onNavigate={() => setDrawerOpen(false)} />
      {drawerOpen && <button className="drawer-backdrop" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} />}
      <div className="app-main">
        <Header sidebarExpanded={!collapsed} navigationOpen={drawerOpen} onToggleSidebar={() => setCollapsed((value) => !value)} onOpenNavigation={() => setDrawerOpen(true)} username={user.username} loggingOut={loggingOut} onLogout={() => void logout()} />
        <main className="main-content">{error && <p className="auth-message app-message" role="alert">{error}</p>}<Outlet /></main>
      </div>
    </div>
  )
}
