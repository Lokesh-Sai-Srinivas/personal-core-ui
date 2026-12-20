import { useCallback, useEffect, useMemo, useState } from 'react'
import { PageContainer } from '../../components/layout/PageContainer.tsx'
import { ApiError } from '../../services/api/errors.ts'
import { apiRequest } from '../../services/api/client.ts'
import { useAuth } from '../../app/useAuth.ts'
import { getCategoryDefinition, type CategoryKey } from './categoryConfig.ts'
import { RecordForm } from './RecordForm.tsx'
import { RecordList, type DataRecord, type SkillActionTarget } from './RecordList.tsx'
import { SkillBatchForm, type SkillBatchValue } from './SkillBatchForm.tsx'

interface SectionPageProps {
  category?: CategoryKey
  title?: string
  description?: string
}

function extractRecords(data: unknown, collectionKey?: string): DataRecord[] {
  if (!collectionKey) return data && typeof data === 'object' && !Array.isArray(data) ? [data as DataRecord] : []
  if (!data || typeof data !== 'object' || Array.isArray(data)) return []
  const values = (data as Record<string, unknown>)[collectionKey]
  return Array.isArray(values) ? values.filter((item): item is DataRecord => !!item && typeof item === 'object' && !Array.isArray(item)) : []
}

export function SectionPage({ category: categoryKey, title, description }: SectionPageProps) {
  const { csrfToken, expireSession } = useAuth()
  const category = categoryKey ? getCategoryDefinition(categoryKey) : null
  const [records, setRecords] = useState<DataRecord[]>([])
  const [loading, setLoading] = useState(Boolean(category))
  const [pageError, setPageError] = useState<string | null>(null)
  const [formRecord, setFormRecord] = useState<DataRecord | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [etag, setEtag] = useState<string | null>(null)
  const [skillBatch, setSkillBatch] = useState<{ category?: DataRecord; index?: number; skill?: DataRecord } | null>(null)

  const load = useCallback(async (showLoading = true) => {
    if (!category) return
    if (showLoading) setLoading(true)
    setPageError(null)
    try {
      const response = await apiRequest<unknown>(`/v1/admin/${category.key}`, etag && !showLoading ? { ifNoneMatch: etag } : {})
      if (response.notModified) return
      setRecords(extractRecords(response.data, category.collectionKey))
      setEtag(response.etag)
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) expireSession()
      setPageError(cause instanceof ApiError ? cause.message : 'Unable to load these records. Try again.')
    } finally {
      if (showLoading) setLoading(false)
    }
  }, [category, etag, expireSession])

  useEffect(() => {
    let active = true
    void Promise.resolve().then(() => { if (active) return load() })
    return () => { active = false }
  }, [load])

  const closeForm = useCallback(() => {
    setFormOpen(false)
    setFormRecord(null)
    setSkillBatch(null)
    setFormError(null)
    setFieldErrors({})
  }, [])

  const openCreate = useCallback(() => {
    setFormRecord(null)
    setFormError(null)
    setFieldErrors({})
    setFormOpen(true)
  }, [])

  const openEdit = useCallback((record: DataRecord) => {
    setSkillBatch(null)
    setFormRecord(record)
    setFormError(null)
    setFieldErrors({})
    setFormOpen(true)
  }, [])

  const submit = useCallback(async (value: DataRecord) => {
    if (!category || !csrfToken) return
    setSaving(true)
    setFormError(null)
    setFieldErrors({})
    const isEdit = formRecord !== null
    const recordId = isEdit && category.idField ? formRecord[category.idField] : undefined
    const path = category.kind === 'singleton'
      ? `/v1/admin/${category.key}`
      : isEdit && recordId !== undefined
        ? `/v1/admin/${category.key}/${encodeURIComponent(String(recordId))}`
        : `/v1/admin/${category.key}`
    try {
      await apiRequest<unknown>(path, {
        method: category.kind === 'singleton' || isEdit ? 'PATCH' : 'POST',
        body: value,
        csrfToken,
        ...(etag ? { ifMatch: etag } : {}),
      })
      closeForm()
      await load()
    } catch (cause) {
      if (cause instanceof ApiError) {
        if (cause.status === 401) expireSession()
        const details: Record<string, string> = {}
        for (const detail of cause.details) {
          const normalizedPath = detail.path?.replace(/^\/+/, '') ?? ''
          const path = normalizedPath
            .replace(new RegExp(`^${category.collectionKey ?? ''}/\\d+/?`), '')
            .replaceAll('/', '.')
          if (path) details[path] = detail.message
        }
        setFieldErrors(details)
        setFormError(cause.status === 409 || cause.status === 412 ? 'This record changed since it was loaded. Reload the section and try again.' : cause.message)
      } else setFormError('Unable to save this record. Try again.')
    } finally {
      setSaving(false)
    }
  }, [category, closeForm, csrfToken, etag, expireSession, formRecord, load])

  const remove = useCallback(async (record: DataRecord) => {
    if (!category || !csrfToken || !category.idField) return
    const rawId = record[category.idField]
    if (rawId === undefined) {
      setPageError(`Cannot delete this ${category.title.toLowerCase()} record because its ${category.idField} field is missing.`)
      return
    }
    if (!window.confirm(`Delete this ${category.title.toLowerCase()} record?`)) return
    const id = String(rawId)
    setDeletingId(id)
    setPageError(null)
    try {
      await apiRequest(`/v1/admin/${category.key}/${encodeURIComponent(id)}`, { method: 'DELETE', csrfToken, ...(etag ? { ifMatch: etag } : {}) })
      await load()
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) expireSession()
      setPageError(cause instanceof ApiError ? cause.message : 'Unable to delete this record. Try again.')
    } finally {
      setDeletingId(null)
    }
  }, [category, csrfToken, etag, expireSession, load])

  const openSkillBatch = useCallback((targetCategory?: DataRecord) => {
    setSkillBatch(targetCategory ? { category: targetCategory } : {})
    setFormError(null)
    setFormOpen(true)
  }, [])

  const editSkill = useCallback((target: SkillActionTarget) => {
    setSkillBatch({ category: target.category, index: target.index, skill: target.skill })
    setFormError(null)
    setFormOpen(true)
  }, [])

  const removeSkill = useCallback(async (skillCategory: DataRecord, index: number) => {
    if (!category || !csrfToken || !category.idField) return
    const id = skillCategory[category.idField]
    if (id === undefined || !Array.isArray(skillCategory.skills)) return
    const skill = skillCategory.skills[index] as DataRecord | undefined
    if (!skill || !window.confirm(`Remove ${String(skill.name ?? 'this skill')} from ${String(skillCategory.name ?? 'this category')}?`)) return
    setDeletingId(String(id))
    setPageError(null)
    try {
      await apiRequest(`/v1/admin/${category.key}/${encodeURIComponent(String(id))}`, {
        method: 'PATCH',
        body: { skills: skillCategory.skills.filter((_, skillIndex) => skillIndex !== index) },
        csrfToken,
        ...(etag ? { ifMatch: etag } : {}),
      })
      await load()
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) expireSession()
      setPageError(cause instanceof ApiError ? cause.message : 'Unable to remove this skill. Try again.')
    } finally { setDeletingId(null) }
  }, [category, csrfToken, etag, expireSession, load])

  const submitSkillBatch = useCallback(async (value: SkillBatchValue) => {
    if (!category || !csrfToken) return
    setSaving(true)
    setFormError(null)
    try {
      if (value.newCategoryName) {
        await apiRequest(`/v1/admin/${category.key}`, {
          method: 'POST', body: { name: value.newCategoryName, skills: value.skills }, csrfToken,
          ...(etag ? { ifMatch: etag } : {}),
        })
      } else {
        const target = skillBatch?.category ?? records.find((record) => String(record.id) === value.categoryId)
        if (!target || target.id === undefined) {
          setFormError('Choose a category before saving these skills.')
          return
        }
        const existingSkills = Array.isArray(target.skills) ? target.skills : []
        const nextSkills = skillBatch?.index === undefined
          ? [...existingSkills, ...value.skills]
          : existingSkills.map((skill, index) => index === skillBatch.index ? value.skills[0] : skill)
        await apiRequest(`/v1/admin/${category.key}/${encodeURIComponent(String(target.id))}`, {
          method: 'PATCH', body: { skills: nextSkills }, csrfToken,
          ...(etag ? { ifMatch: etag } : {}),
        })
      }
      setSkillBatch(null)
      setFormOpen(false)
      await load()
    } catch (cause) {
      if (cause instanceof ApiError) {
        if (cause.status === 401) expireSession()
        setFormError(cause.status === 409 || cause.status === 412 ? 'This category changed since it was loaded. Reload and try again.' : cause.message)
      } else setFormError('Unable to save these skills. Try again.')
    } finally { setSaving(false) }
  }, [category, csrfToken, etag, expireSession, load, records, skillBatch])

  const heading = useMemo(() => category ? { title: category.title, description: category.description } : { title: title ?? 'Page not found', description: description ?? 'The page you’re looking for doesn’t exist or may have moved.' }, [category, description, title])
  if (!category) return <PageContainer {...heading}><div className="empty-panel"><p>This page doesn’t exist.</p></div></PageContainer>

  return <PageContainer {...heading}>
    {formOpen ? <div className="record-dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) closeForm() }}><section className="records-panel form-dialog-panel" role="dialog" aria-modal="true" aria-labelledby="record-dialog-title"><div className="records-toolbar"><h2 id="record-dialog-title">{skillBatch ? skillBatch.skill ? 'Edit skill' : 'Add skills' : formRecord ? `Edit ${category.title.toLowerCase()}` : `Add ${category.title.replace(/s$/, '').toLowerCase()}`}</h2><button className="dialog-close" type="button" aria-label="Close form" onClick={closeForm}>×</button></div>{formError && <div className="form-error" role="alert">{formError}</div>}{skillBatch ? <SkillBatchForm categories={records} initialCategory={skillBatch.category} initialSkills={skillBatch.skill ? [skillBatch.skill] : undefined} saving={saving} onCancel={closeForm} onSubmit={(value) => void submitSkillBatch(value)} /> : <RecordForm category={category} initialValue={formRecord ?? undefined} errors={fieldErrors} saving={saving} onCancel={closeForm} onSubmit={(value) => void submit(value)} />}</section></div> : <RecordList category={category} records={records} loading={loading} error={pageError} onCreate={openCreate} onEdit={openEdit} onDelete={(record) => void remove(record)} onAddSkills={openSkillBatch} onEditSkill={editSkill} onDeleteSkill={(record, index) => void removeSkill(record, index)} deletingId={deletingId} />}
  </PageContainer>
}
