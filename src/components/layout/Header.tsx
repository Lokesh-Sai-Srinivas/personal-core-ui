import { useLocation } from 'react-router-dom'

interface HeaderProps {
  sidebarExpanded: boolean
  navigationOpen: boolean
  username: string
  loggingOut: boolean
  onToggleSidebar: () => void
  onOpenNavigation: () => void
  onLogout: () => void
}

const pageTitles: Record<string, string> = {
  '/': 'Overview', '/profile': 'Profile', '/social-profiles': 'Social Profiles', '/education': 'Education',
  '/skills': 'Skills', '/projects': 'Projects', '/certifications': 'Certifications', '/experience': 'Experience',
  '/achievements': 'Achievements', '/languages': 'Languages', '/preferences': 'Preferences', '/documents': 'Documents',
}

export function Header({ sidebarExpanded, navigationOpen, username, loggingOut, onToggleSidebar, onOpenNavigation, onLogout }: HeaderProps) {
  const { pathname } = useLocation()
  const title = pageTitles[pathname] ?? 'Page not found'

  return (
    <header className="app-header">
      <div className="header-leading">
        <button className="icon-button desktop-toggle" onClick={onToggleSidebar} aria-label="Toggle sidebar" aria-expanded={sidebarExpanded} aria-controls="primary-navigation" title="Toggle sidebar">
          <MenuIcon />
        </button>
        <button className="icon-button mobile-toggle" onClick={onOpenNavigation} aria-label="Open navigation" aria-haspopup="dialog" aria-expanded={navigationOpen} aria-controls="primary-navigation" title="Open navigation">
          <MenuIcon />
        </button>
        <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-separator">/</span><strong>{title}</strong></div>
      </div>
      <div className="account-actions">
        <div className="account-button" aria-label={`Signed in as ${username}`}>
          <span className="account-avatar" aria-hidden="true">{username.slice(0, 1).toUpperCase() || 'P'}</span>
          <span className="account-label">{username}</span>
        </div>
        <button className="signout-button" type="button" onClick={onLogout} disabled={loggingOut}>
          {loggingOut ? 'Signing out…' : 'Sign out'}
        </button>
      </div>
    </header>
  )
}

function MenuIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
}
