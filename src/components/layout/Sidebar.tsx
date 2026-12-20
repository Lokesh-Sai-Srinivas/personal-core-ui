import { NavLink } from 'react-router-dom'

interface SidebarProps {
  collapsed: boolean
  drawerOpen: boolean
  onNavigate: () => void
}

const groups = [
  { label: 'Workspace', links: [{ title: 'Overview', path: '/', icon: 'overview' }, { title: 'Profile', path: '/profile', icon: 'profile' }] },
  { label: 'Personal Data', links: [
    { title: 'Social Profiles', path: '/social-profiles', icon: 'social' }, { title: 'Education', path: '/education', icon: 'education' },
    { title: 'Skills', path: '/skills', icon: 'skills' }, { title: 'Projects', path: '/projects', icon: 'projects' },
    { title: 'Certifications', path: '/certifications', icon: 'certifications' }, { title: 'Experience', path: '/experience', icon: 'experience' },
    { title: 'Achievements', path: '/achievements', icon: 'achievements' }, { title: 'Languages', path: '/languages', icon: 'languages' },
  ] },
  { label: 'Configuration', links: [{ title: 'Preferences', path: '/preferences', icon: 'preferences' }, { title: 'Documents', path: '/documents', icon: 'documents' }] },
]

export function Sidebar({ collapsed, drawerOpen, onNavigate }: SidebarProps) {
  return (
    <aside id="primary-navigation" className={`sidebar${drawerOpen ? ' sidebar--open' : ''}`} aria-label="Primary navigation"
      role={drawerOpen ? 'dialog' : 'complementary'} aria-modal={drawerOpen || undefined}>
      <NavLink to="/" className="brand" onClick={onNavigate} aria-label="Personal Core home">
        <span className="brand-mark" aria-hidden="true"><BrandIcon /></span>
        <span className="brand-name">Personal Core</span>
      </NavLink>
      <nav className="sidebar-nav">
        {groups.map((group) => (
          <div className="nav-group" key={group.label}>
            <div className="nav-group-label">{group.label}</div>
            {group.links.map((link) => (
              <NavLink key={link.path} to={link.path} end={link.path === '/'} onClick={onNavigate}
                className={({ isActive }) => `nav-link${isActive ? ' nav-link--active' : ''}`} title={collapsed ? link.title : undefined}>
                <NavIcon name={link.icon} />
                <span className="nav-link-label">{link.title}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="sidebar-footer"><span className="status-dot" /> <span className="sidebar-footer-label">Personal workspace</span></div>
    </aside>
  )
}

function BrandIcon() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 20.1 7v10L12 21.2 3.9 17V7L12 2.8Z" /><path d="m8 12 2.5 2.5L16.5 8.5" /></svg>
}

function NavIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    overview: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
    profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21a8 8 0 0 1 16 0',
    social: 'M12 8a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 22a10 10 0 0 1 20 0M19 3a4 4 0 0 1 0 8M22 22a8 8 0 0 0-4-7',
    education: 'M2 9 12 4l10 5-10 5L2 9Zm4 3v5c4 3 8 3 12 0v-5M22 9v6',
    skills: 'M12 2 14.8 8.2 21.5 9l-4.9 4.7 1.2 6.7L12 17.2l-5.8 3.2 1.2-6.7L2.5 9l6.7-.8L12 2Z',
    projects: 'M3 7h7l2 2h9v11H3zM3 7V5h7l2 2',
    certifications: 'M6 3h12v12H6zM9 15v6l3-2 3 2v-6M9 7h6M9 10h4',
    experience: 'M3 7h18v14H3zM8 7V4h8v3M3 12h18M10 12v2h4v-2',
    achievements: 'm12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z',
    languages: 'M3 5h12M9 3v2c0 6-3 10-7 12M5 10c1.5 3 4 5 7 6M14 20l4-10 4 10M15.5 17h5',
    preferences: 'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 3.1-.2-.1a1.7 1.7 0 0 0-1.8.1l-.2.1h-3.6l-.1-.2a1.7 1.7 0 0 0-1.6-.9h-.2l-1.8-3.1.1-.2a1.7 1.7 0 0 0 0-1.8l-.1-.2 1.8-3.1h.2a1.7 1.7 0 0 0 1.6-.9l.1-.2h3.6l.2.1a1.7 1.7 0 0 0 1.8.1l.2-.1 1.8 3.1-.1.1a1.7 1.7 0 0 0-.3 1.9Z',
    documents: 'M6 3h8l4 4v14H6zM14 3v5h5M9 12h6M9 16h6',
  }
  return <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={paths[name] ?? paths.documents} /></svg>
}
