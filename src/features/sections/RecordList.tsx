import { useState } from 'react'
import type { CategoryDefinition, CategoryKey } from './categoryConfig.ts'

export type DataRecord = Record<string, unknown>
export interface SkillActionTarget { category: DataRecord; index: number; skill: DataRecord }
interface RecordListProps {
  category: CategoryDefinition
  records: DataRecord[]
  loading: boolean
  error: string | null
  onCreate: () => void
  onEdit: (record: DataRecord) => void
  onDelete: (record: DataRecord) => void
  onAddSkills: (category?: DataRecord) => void
  onEditSkill: (target: SkillActionTarget) => void
  onDeleteSkill: (category: DataRecord, index: number) => void
  deletingId: string | null
}

function text(value: unknown): string {
  if (value === undefined || value === null || value === '') return ''
  if (Array.isArray(value)) return value.map((item) => typeof item === 'string' ? item : '').filter(Boolean).join(', ')
  return typeof value === 'object' ? '' : String(value)
}

function pretty(value: unknown): string {
  return text(value).replaceAll('_', ' ')
}

function safeUrl(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null
  try {
    const url = new URL(value)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch { return null }
}

function sortedRecords(category: CategoryKey, records: DataRecord[]): DataRecord[] {
  const field = category === 'education' || category === 'experience' ? 'start_date' : category === 'achievements' ? 'year' : null
  return field ? [...records].sort((left, right) => String(right[field] ?? '').localeCompare(String(left[field] ?? ''))) : records
}

function Link({ value, label }: { value: unknown; label?: string }) {
  const href = safeUrl(value)
  return href ? <a className="record-link" href={href} target="_blank" rel="noreferrer">{label ?? href}</a> : null
}

function Chips({ values }: { values: unknown }) {
  const chips = Array.isArray(values) ? values.filter((item): item is string => typeof item === 'string' && Boolean(item)) : []
  return chips.length ? <div className="record-chips">{chips.map((chip) => <span className="record-chip" key={chip}>{chip.replaceAll('_', ' ')}</span>)}</div> : null
}

function Meta({ label, value }: { label: string; value: unknown }) {
  const content = pretty(value)
  return content ? <div className="record-meta"><span>{label}</span><strong>{content}</strong></div> : null
}

function RecordActions({ onEdit, onDelete, deleting }: { onEdit: () => void; onDelete?: () => void; deleting: boolean }) {
  return <div className="card-actions"><button type="button" className="text-button" onClick={onEdit}>Edit</button>{onDelete && <button type="button" className="text-button text-button-danger" disabled={deleting} onClick={onDelete}>{deleting ? 'Deleting…' : 'Delete'}</button>}</div>
}

function SkillCards({ records, onEdit, onDelete, onAddSkills, onEditSkill, onDeleteSkill }: { records: DataRecord[]; onEdit: (record: DataRecord) => void; onDelete: (record: DataRecord) => void; onAddSkills: (category?: DataRecord) => void; onEditSkill: (target: SkillActionTarget) => void; onDeleteSkill: (category: DataRecord, index: number) => void }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  return <div className="category-cards skill-cards">{records.map((record) => {
    const skills = Array.isArray(record.skills) ? record.skills.filter((skill): skill is DataRecord => !!skill && typeof skill === 'object' && !Array.isArray(skill)) : []
    const id = text(record.id) || text(record.name)
    const showAll = expanded[id] ?? false
    return <article className="record-card skill-category-card" key={id}>
      <div className="record-card-heading"><div><h2>{text(record.name) || 'Skill category'}</h2><p>{skills.length} {skills.length === 1 ? 'skill' : 'skills'}</p></div><div className="card-actions"><button className="text-button" type="button" onClick={() => onEdit(record)}>Edit category</button><button className="text-button text-button-danger" type="button" onClick={() => onDelete(record)}>Delete</button></div></div>
      <div className="skill-chip-list">{(showAll ? skills : skills.slice(0, 6)).map((skill, index) => <span className="skill-pill" key={`${text(skill.name)}-${index}`}><strong>{text(skill.name)}</strong>{text(skill.proficiency) && <small>{pretty(skill.proficiency)}</small>}{text(skill.tags) && <small className="skill-tags">{text(skill.tags)}</small>}<button type="button" className="skill-pill-action" aria-label={`Edit ${text(skill.name)}`} onClick={() => onEditSkill({ category: record, index, skill })}>Edit</button><button type="button" className="skill-pill-remove" aria-label={`Remove ${text(skill.name)}`} onClick={() => onDeleteSkill(record, index)}>×</button></span>)}</div>
      <div className="skill-card-footer">{skills.length > 6 && <button className="inline-action" type="button" onClick={() => setExpanded((current) => ({ ...current, [id]: !showAll }))}>{showAll ? 'Show less' : `Show all ${skills.length}`}</button>}<button className="inline-action" type="button" onClick={() => onAddSkills(record)}>+ Add skills</button></div>
    </article>
  })}</div>
}

function CategoryCards({ category, records, onEdit, onDelete, deletingId, onAddSkills, onEditSkill, onDeleteSkill }: { category: CategoryKey; records: DataRecord[]; onEdit: (record: DataRecord) => void; onDelete: (record: DataRecord) => void; deletingId: string | null; onAddSkills: (category?: DataRecord) => void; onEditSkill: (target: SkillActionTarget) => void; onDeleteSkill: (category: DataRecord, index: number) => void }) {
  if (category === 'skills') return <SkillCards records={records} onEdit={onEdit} onDelete={onDelete} onAddSkills={onAddSkills} onEditSkill={onEditSkill} onDeleteSkill={onDeleteSkill} />
  if (category === 'profile') {
    const profile = records[0] ?? {}
    const location = profile.location && typeof profile.location === 'object' ? profile.location as DataRecord : {}
    const summaries = profile.summaries && typeof profile.summaries === 'object' ? Object.entries(profile.summaries as DataRecord).filter(([, value]) => typeof value === 'string' && value) : []
    return <article className="record-card profile-card"><div className="profile-overview"><div className="profile-monogram" aria-hidden="true">{text(profile.full_name).split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || 'PC'}</div><div className="profile-title"><h2>{text(profile.full_name) || 'Profile details'}</h2>{text(profile.preferred_name) && <span className="record-subtle">Preferred name: {text(profile.preferred_name)}</span>}{text(profile.headline) && <p>{text(profile.headline)}</p>}<span className="record-subtle">{[text(location.city), text(location.state), text(location.country), text(location.timezone)].filter(Boolean).join(' · ')}</span></div><RecordActions onEdit={() => onEdit(profile)} deleting={false} /></div><div className="profile-info-grid"><section><h3>Contact</h3><Meta label="Email" value={profile.email} /><Meta label="Phone" value={profile.phone} /></section><section><h3>Professional summary</h3>{summaries.map(([name, value]) => <div className="summary-item" key={name}><span>{pretty(name)}</span><p>{String(value)}</p></div>)}{Boolean(profile.availability && typeof profile.availability === 'object') && Object.entries(profile.availability as DataRecord).map(([name, value]) => <Meta key={name} label={name.replaceAll('_', ' ')} value={value} />)}</section></div></article>
  }
  if (category === 'preferences') {
    const item = records[0] ?? {}
    return <article className="record-card preference-card"><div className="record-card-heading"><div><div className="record-kicker">Career direction</div><h2>Your preferences</h2></div><RecordActions onEdit={() => onEdit(item)} deleting={false} /></div><div className="preference-group"><h3>Target roles</h3><Chips values={item.target_roles} /></div><div className="preference-columns"><section className="preference-group"><h3>Work modes</h3><Chips values={item.work_modes} /></section><section className="preference-group"><h3>Opportunity types</h3><Chips values={item.opportunity_types} /></section></div><div className="preference-group"><h3>Preferred locations</h3><Chips values={item.preferred_locations} /></div></article>
  }

  return <div className={`category-cards category-cards--${category}`}>{sortedRecords(category, records).map((record, index) => {
    const id = text(record.id) || text(record.language) || `${category}-${index}`
    const action = <RecordActions onEdit={() => onEdit(record)} onDelete={() => onDelete(record)} deleting={deletingId === id} />
    if (category === 'social_profiles') return <article className="record-card social-card" key={id}><div className="record-card-heading"><div><div className="record-kicker">Profile</div><h2>{text(record.platform)}</h2></div>{action}</div><Meta label="Username" value={record.username} /><Link value={record.url} label={text(record.url)} />{text(record.notes) && <p className="record-note">{text(record.notes)}</p>}</article>
    if (category === 'education') return <article className="record-card education-card" key={id}><div className="record-card-heading"><div><div className="record-kicker">Education</div><h2>{text(record.institution)}</h2><p>{[text(record.degree), text(record.field_of_study)].filter(Boolean).join(' · ')}</p></div>{action}</div><div className="record-meta-row"><Meta label="Dates" value={[text(record.start_date), text(record.end_date)].filter(Boolean).join(' — ')} /><Meta label="Location" value={record.location} /><Meta label="Status" value={record.status} /><Meta label="Grade" value={record.grade && typeof record.grade === 'object' ? (record.grade as DataRecord).display ?? `${text((record.grade as DataRecord).value)} / ${text((record.grade as DataRecord).scale)}` : undefined} /></div><Chips values={record.coursework} /></article>
    if (category === 'projects') {
      const links = record.links && typeof record.links === 'object' ? record.links as DataRecord : {}
      const timeline = record.timeline && typeof record.timeline === 'object' ? record.timeline as DataRecord : {}
      return <article className="record-card project-card" key={id}><div className="record-card-heading"><div><div className="record-kicker">{pretty(record.category)}{record.featured === true ? ' · Featured' : ''}{record.is_fork === true ? ' · Fork' : ''}</div><h2>{text(record.name)}</h2>{text(record.tagline) && <p>{text(record.tagline)}</p>}</div>{action}</div><details className="record-expand project-description"><summary>Project summary</summary><p className="record-summary">{text(record.summary)}</p></details>{Array.isArray(record.highlights) && record.highlights.length > 0 && <details className="record-expand"><summary>Highlights</summary><ul>{record.highlights.map((entry) => <li key={String(entry)}>{String(entry)}</li>)}</ul></details>}<Chips values={record.tech_stack} /><div className="record-meta-row"><Meta label="Primary language" value={record.primary_language} /><Meta label="Period" value={timeline.resume_period} /><Meta label="GitHub account" value={record.github_account} /><Meta label="Repository created" value={timeline.repo_created_at} /><Meta label="Repository updated" value={timeline.repo_updated_at} /></div><Chips values={record.metrics} /><div className="record-links"><Link value={links.github} label="GitHub" /><Link value={links.live_demo} label="Live demo" /><Link value={links.render_dashboard} label="Dashboard" /></div></article>
    }
    if (category === 'certifications') return <article className="record-card certification-card" key={id}><div className="record-card-heading"><div><div className="record-kicker">Certification</div><h2>{text(record.name)}</h2><p>{text(record.issuer)}</p></div>{action}</div><div className="record-meta-row"><Meta label="Issued" value={record.issue_year} /><Meta label="Duration" value={record.duration_hours ? `${text(record.duration_hours)} hours` : undefined} /></div><Chips values={record.skills} /><div className="record-links"><Link value={record.credential_url} label="View credential" /><Link value={record.drive_folder_url} label="Reference folder" /></div>{text(record.notes) && <p className="record-note">{text(record.notes)}</p>}</article>
    if (category === 'experience') return <article className="record-card experience-card" key={id}><div className="timeline-marker" aria-hidden="true" /><div className="record-card-heading"><div><div className="record-kicker">{pretty(record.type)}</div><h2>{text(record.role)}</h2><p>{text(record.organization)}</p></div>{action}</div><div className="record-meta-row"><Meta label="Dates" value={[text(record.start_date), text(record.end_date)].filter(Boolean).join(' — ')} /><Meta label="Location" value={record.location} /><Meta label="Duration" value={record.duration_hours ? `${text(record.duration_hours)} hours` : undefined} /><Meta label="Certificate reference" value={record.certificate_id} /></div><ul className="record-bullets">{(Array.isArray(record.highlights) ? record.highlights : []).map((entry) => <li key={String(entry)}>{String(entry)}</li>)}</ul><Chips values={record.skills_used} /></article>
    if (category === 'achievements') { const metrics = record.metrics && typeof record.metrics === 'object' ? Object.entries(record.metrics as DataRecord) : []; return <article className="record-card achievement-card" key={id}><div className="record-card-heading"><div><div className="record-kicker">{pretty(record.category)}{record.year ? ` · ${text(record.year)}` : ''}</div><h2>{text(record.title)}</h2></div>{action}</div><p className="record-summary">{text(record.description)}</p><div className="record-meta-row">{metrics.map(([name, value]) => <Meta key={name} label={name} value={value} />)}</div><Chips values={record.badges} /></article> }
    if (category === 'languages') return <article className="record-card language-card" key={id}><div className="language-mark" aria-hidden="true">文</div><div><h2>{text(record.language)}</h2><span className="record-badge">{pretty(record.proficiency)}</span></div>{action}</article>
    if (category === 'documents') return <article className="record-card document-card" key={id}><div className="document-mark" aria-hidden="true">DOC</div><div className="document-content"><div className="record-kicker">{pretty(record.type)}</div><h2>{text(record.title)}</h2><Meta label="Focus area" value={record.focus_area} />{text(record.notes) && <p className="record-note">{text(record.notes)}</p>}<Link value={record.url} label="Open reference" /></div>{action}</article>
    return null
  })}</div>
}

export function RecordList({ category, records, loading, error, onCreate, onEdit, onDelete, onAddSkills, onEditSkill, onDeleteSkill, deletingId }: RecordListProps) {
  if (loading) return <div className="section-loading" role="status"><span className="loading-dot" /> Loading {category.title.toLowerCase()}…</div>
  return <section className={`records-panel records-panel--${category.key}`} aria-label={`${category.title} records`}>
    <div className="records-toolbar"><div><div className="record-kicker">Your workspace</div><h2>{category.kind === 'singleton' ? 'Overview' : `${records.length} ${records.length === 1 ? 'record' : 'records'}`}</h2></div>{category.kind === 'collection' && <div className="toolbar-actions">{category.key === 'skills' && <button className="button button-secondary" onClick={() => onAddSkills()} type="button">+ Add skills</button>}<button className="button button-primary" onClick={onCreate} type="button">{category.key === 'skills' ? 'Add category' : `+ Add ${category.title.replace(/s$/, '').toLowerCase()}`}</button></div>}</div>
    {error && <div className="form-error" role="alert">{error}</div>}
    {records.length === 0 ? <div className="empty-panel"><div className="empty-illustration" aria-hidden="true">＋</div><h3>No {category.title.toLowerCase()} yet</h3><p>Add an entry when you’re ready. Your data stays in your Personal Core.</p>{category.kind === 'collection' && <button className="button button-secondary" type="button" onClick={onCreate}>Add your first {category.title.replace(/s$/, '').toLowerCase()}</button>}</div> : <CategoryCards category={category.key} records={records} onEdit={onEdit} onDelete={onDelete} deletingId={deletingId} onAddSkills={onAddSkills} onEditSkill={onEditSkill} onDeleteSkill={onDeleteSkill} />}
  </section>
}
